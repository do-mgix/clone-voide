(() => {
  'use strict';

  const LOCAL_CATALOG = window.INFINITV_CHANNELS || [];
  const GUARANTEED_FALLBACKS = window.INFINITV_FALLBACKS || [];

  // DOM Elements
  const screenFrame = document.getElementById('screenFrame');
  const staticCanvas = document.getElementById('staticCanvas');
  const staticCtx = staticCanvas.getContext('2d', { alpha: false });
  const nextChannelBtn = document.getElementById('nextChannelBtn');
  const ledDigits = document.getElementById('ledDigits');
  const osdCorner = document.getElementById('osdCorner');
  const osdChNumber = document.getElementById('osdChNumber');
  const osdBanner = document.getElementById('osdBanner');
  const osdBadge = document.getElementById('osdBadge');
  const osdNetwork = document.getElementById('osdNetwork');
  const osdCategory = document.getElementById('osdCategory');
  const osdProgram = document.getElementById('osdProgram');
  const osdClock = document.getElementById('osdClock');
  const osdProgressFill = document.getElementById('osdProgressFill');
  const osdTimecode = document.getElementById('osdTimecode');
  const muteHint = document.getElementById('muteHint');

  // Random YouTube Queue State
  const upcomingQueue = [];
  const seenVideoIds = new Set();
  let localDeck = [];
  let isLiveApiAvailable =
    window.location.protocol === 'http:' || window.location.protocol === 'https:';
  let refillInFlight = null;

  // Player & Channel State
  let channelNumber = 1;
  let currentVideo = null;
  let bootVideoId = null;
  let player = null;
  let isPlayerReady = false;
  let isAudioUnlocked = false;
  let tuneToken = 0;
  let activeDuration = 180;
  let activeStartSeconds = 15;
  let fallbackIndex = 0;
  let errorCountForTune = 0;
  let lastTuneAt = 0;

  // Timers
  let loadDebounceTimer = null;
  let staticMinTimer = null;
  let postPlayRevealTimer = null;
  let staticSafetyTimer = null;
  let osdHideTimer = null;
  let buttonPressTimer = null;
  let staticMinElapsed = false;
  let videoHasStartedPlaying = false;
  let postPlayDelayElapsed = false;

  // Static Canvas Animation State
  let staticAnimId = null;
  let staticVisible = true;
  let staticLastFrame = 0;
  staticCanvas.width = 180;
  staticCanvas.height = 102;
  const staticImageData = staticCtx.createImageData(staticCanvas.width, staticCanvas.height);

  // Web Audio Synthesizer (tactile click + analog TV static hiss)
  let audioCtx = null;

  function ensureAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playButtonClick() {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.032);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function playStaticBurst(durationSec = 0.36) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const sampleRate = audioCtx.sampleRate;
    const frameCount = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < frameCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750, now);
    filter.Q.setValueAtTime(0.65, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.025);
    gain.gain.setValueAtTime(0.065, now + Math.max(0.04, durationSec - 0.1));
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(now);
    noise.stop(now + durationSec);
  }

  // Formatting & Random Helpers
  function formatChannelNumber(num) {
    return String(num).padStart(2, '0');
  }

  function formatDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds || 0));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  function getRandomStartSeconds(duration) {
    const dur = Math.max(45, Math.floor(duration || 180));
    const minStart = dur > 140 ? Math.floor(dur * 0.05) : 5;
    const tailBuffer = Math.min(45, Math.floor(dur * 0.14));
    const maxStart = Math.max(minStart + 10, dur - tailBuffer);
    return Math.floor(minStart + Math.random() * (maxStart - minStart));
  }

  function shuffleArray(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Random Video Sourcing (Live YouTube API + Shuffled Local Fallback)
  async function fetchMoreRandomVideos(count = 6) {
    if (!isLiveApiAvailable) return false;
    if (refillInFlight) return refillInFlight;

    refillInFlight = (async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(`/api/random-videos?count=${count}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        clearTimeout(timeout);

        const contentType = res.headers.get('content-type') || '';
        if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
          // Running via static file server without server.mjs
          isLiveApiAvailable = false;
          return false;
        }
        if (!res.ok) return false;

        const payload = await res.json();
        const list = Array.isArray(payload.videos) ? payload.videos : [];
        let added = 0;

        for (const item of list) {
          if (!item || !item.videoId || seenVideoIds.has(item.videoId)) continue;
          seenVideoIds.add(item.videoId);
          upcomingQueue.push({
            videoId: item.videoId,
            network: item.network || 'CANAL YOUTUBE',
            category: item.category || 'ALEATÓRIO',
            program: item.title || item.program || 'Transmissão Aleatória',
            duration: Number(item.duration) || 300,
          });
          added += 1;
        }
        return added > 0;
      } catch {
        return false;
      } finally {
        refillInFlight = null;
      }
    })();

    return refillInFlight;
  }

  function pullFromLocalRandomDeck() {
    if (!localDeck.length) {
      localDeck = shuffleArray(LOCAL_CATALOG);
    }
    const item = localDeck.pop();
    if (!item) {
      const fb = GUARANTEED_FALLBACKS[0] || {
        videoId: 'aqz-KE-bpKQ',
        duration: 635,
        program: 'Big Buck Bunny 4K',
      };
      return {
        videoId: fb.videoId,
        network: 'INFINITV CABO',
        category: 'ALEATÓRIO',
        program: fb.program,
        duration: fb.duration,
      };
    }
    return {
      videoId: item.videoId,
      network: item.network,
      category: item.category,
      program: item.program,
      duration: item.duration,
    };
  }

  function pullNextRandomVideo() {
    let next = null;
    if (upcomingQueue.length > 0) {
      next = upcomingQueue.shift();
    } else {
      next = pullFromLocalRandomDeck();
    }

    // Top up live YouTube queue asynchronously in background
    if (isLiveApiAvailable && upcomingQueue.length < 5) {
      fetchMoreRandomVideos(6);
    }

    return next;
  }

  // Analog TV Static Renderer
  function renderStaticFrame(timestamp) {
    if (!staticVisible) {
      staticAnimId = null;
      return;
    }

    if (timestamp - staticLastFrame >= 32) {
      staticLastFrame = timestamp;
      const pixels = staticImageData.data;
      const width = staticCanvas.width;
      const height = staticCanvas.height;
      const bandY = Math.floor(Math.random() * height);
      const bandHeight = 4 + Math.floor(Math.random() * 10);

      let ptr = 0;
      for (let y = 0; y < height; y++) {
        const inBand = y >= bandY && y < bandY + bandHeight;
        for (let x = 0; x < width; x++) {
          let v = (Math.random() * 215) | 0;
          if (inBand) {
            v = Math.min(255, v + 45);
          }
          pixels[ptr++] = v;
          pixels[ptr++] = v;
          pixels[ptr++] = Math.min(255, v + 8);
          pixels[ptr++] = 255;
        }
      }
      staticCtx.putImageData(staticImageData, 0, 0);
    }

    staticAnimId = requestAnimationFrame(renderStaticFrame);
  }

  function showStatic() {
    staticVisible = true;
    staticCanvas.classList.add('is-visible');
    screenFrame.classList.add('is-tuning');
    if (!staticAnimId) {
      staticAnimId = requestAnimationFrame(renderStaticFrame);
    }
  }

  function hideStatic() {
    staticVisible = false;
    staticCanvas.classList.remove('is-visible');
    screenFrame.classList.remove('is-tuning');
    if (staticAnimId) {
      cancelAnimationFrame(staticAnimId);
      staticAnimId = null;
    }
  }

  function triggerZapFlash() {
    screenFrame.classList.remove('zap-flash');
    void screenFrame.offsetWidth;
    screenFrame.classList.add('zap-flash');
  }

  function maybeRevealBroadcast() {
    if (staticMinElapsed && videoHasStartedPlaying && postPlayDelayElapsed) {
      clearTimeout(staticSafetyTimer);
      hideStatic();
    }
  }

  function schedulePostPlayReveal(expectedToken) {
    clearTimeout(postPlayRevealTimer);
    postPlayDelayElapsed = false;
    // Wait ~900ms after PLAYING so YouTube's center play/pause bezel animation
    // finishes completely behind the TV static before revealing the video
    postPlayRevealTimer = setTimeout(() => {
      if (expectedToken !== tuneToken) return;
      postPlayDelayElapsed = true;
      maybeRevealBroadcast();
    }, 900);
  }

  function armPlaybackWatchdog(expectedToken) {
    clearTimeout(staticSafetyTimer);
    staticSafetyTimer = setTimeout(() => {
      if (expectedToken !== tuneToken) return;
      if (videoHasStartedPlaying) {
        postPlayDelayElapsed = true;
        staticMinElapsed = true;
        hideStatic();
      } else if (isAudioUnlocked) {
        // Video hung before playing; switch to another random video behind static
        recoverWithAnotherRandomVideo(expectedToken);
      } else {
        // Retry muted autoplay once behind static (never expose YT play/pause icon)
        try {
          if (player && isPlayerReady) {
            player.mute();
            player.playVideo();
          }
        } catch (_) {}
      }
    }, 5500);
  }

  // OSD & Clock Updates
  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    osdClock.textContent = `${hh}:${mm}`;
  }

  function updateProgressUI(currentTime, duration) {
    const safeDur = Math.max(1, duration || activeDuration || 1);
    const safeCur = Math.min(safeDur, Math.max(0, currentTime || 0));
    const pct = Math.min(100, Math.max(0, (safeCur / safeDur) * 100));
    osdProgressFill.style.width = `${pct.toFixed(1)}%`;
    osdTimecode.textContent = `${formatDuration(safeCur)} / ${formatDuration(safeDur)}`;
  }

  function updateChannelUI(chNum, video, startSeconds) {
    const code = formatChannelNumber(chNum);
    ledDigits.textContent = code;
    osdChNumber.textContent = `CH ${code}`;
    osdBadge.textContent = code;
    osdNetwork.textContent = video ? video.network : 'SINTONIZANDO...';
    osdCategory.textContent = video ? video.category : 'CABO';
    osdProgram.textContent = video ? video.program : 'Buscando sinal aleatório no YouTube...';
    updateClock();
    updateProgressUI(startSeconds, activeDuration);
    showOSD();
  }

  function showOSD() {
    osdCorner.classList.add('is-visible');
    osdBanner.classList.add('is-visible');
    clearTimeout(osdHideTimer);
    osdHideTimer = setTimeout(() => {
      osdCorner.classList.remove('is-visible');
      osdBanner.classList.remove('is-visible');
    }, 4800);
  }

  // Audio Unlock (browser autoplay policy)
  function unlockAudio() {
    ensureAudioContext();
    if (!isAudioUnlocked) {
      isAudioUnlocked = true;
      muteHint.hidden = true;
    }
    if (player && isPlayerReady) {
      try {
        player.unMute();
        player.setVolume(100);
      } catch (_) {}
    }
  }

  // Tune a Random YouTube Video at a Random Timestamp
  function tuneVideo(video, options = {}) {
    const { immediate = false, playFx = true } = options;
    currentVideo = video;
    tuneToken += 1;
    const myToken = tuneToken;
    errorCountForTune = 0;

    activeDuration = video.duration;
    activeStartSeconds = getRandomStartSeconds(video.duration);
    staticMinElapsed = false;
    videoHasStartedPlaying = false;
    postPlayDelayElapsed = false;

    clearTimeout(loadDebounceTimer);
    clearTimeout(staticMinTimer);
    clearTimeout(postPlayRevealTimer);
    clearTimeout(staticSafetyTimer);

    showStatic();
    triggerZapFlash();
    if (playFx) {
      playButtonClick();
      playStaticBurst(0.36);
    }

    updateChannelUI(channelNumber, video, activeStartSeconds);

    const startPlayback = () => {
      if (myToken !== tuneToken) return;

      staticMinTimer = setTimeout(() => {
        if (myToken !== tuneToken) return;
        staticMinElapsed = true;
        maybeRevealBroadcast();
      }, 360);

      armPlaybackWatchdog(myToken);

      if (player && isPlayerReady) {
        try {
          if (isAudioUnlocked) {
            player.unMute();
            player.setVolume(100);
          }
          player.loadVideoById({
            videoId: video.videoId,
            startSeconds: activeStartSeconds,
          });
        } catch (err) {
          console.warn('InfiniTV: erro ao carregar vídeo, tentando próximo aleatório', err);
          recoverWithAnotherRandomVideo(myToken);
        }
      }
    };

    const nowMs = performance.now();
    const isRapidSurf = nowMs - lastTuneAt < 180;
    lastTuneAt = nowMs;

    if (immediate || !isRapidSurf) {
      startPlayback();
    } else {
      loadDebounceTimer = setTimeout(startPlayback, 130);
    }
  }

  function recoverWithAnotherRandomVideo(expectedToken) {
    if (expectedToken !== tuneToken || !player || !isPlayerReady) return;
    if (errorCountForTune >= 4) {
      hideStatic();
      return;
    }

    errorCountForTune += 1;

    let replacement = null;
    if (upcomingQueue.length > 0 && errorCountForTune <= 2) {
      replacement = upcomingQueue.shift();
      if (isLiveApiAvailable && upcomingQueue.length < 5) {
        fetchMoreRandomVideos(6);
      }
    } else if (GUARANTEED_FALLBACKS.length > 0) {
      const fb = GUARANTEED_FALLBACKS[fallbackIndex % GUARANTEED_FALLBACKS.length];
      fallbackIndex += 1;
      replacement = {
        videoId: fb.videoId,
        network: 'SINAL RESERVA',
        category: 'CABO',
        program: fb.program,
        duration: fb.duration,
      };
    }

    if (!replacement) {
      hideStatic();
      return;
    }

    currentVideo = replacement;
    activeDuration = replacement.duration;
    activeStartSeconds = getRandomStartSeconds(replacement.duration);
    updateChannelUI(channelNumber, replacement, activeStartSeconds);

    try {
      if (isAudioUnlocked) {
        player.unMute();
        player.setVolume(100);
      }
      player.loadVideoById({
        videoId: replacement.videoId,
        startSeconds: activeStartSeconds,
      });
    } catch (_) {
      hideStatic();
    }
  }

  // Single Action: Advance One Channel Forward (CH +)
  function animateButtonPress() {
    nextChannelBtn.classList.add('is-pressed');
    clearTimeout(buttonPressTimer);
    buttonPressTimer = setTimeout(() => {
      nextChannelBtn.classList.remove('is-pressed');
    }, 135);
  }

  function goToNextChannel() {
    unlockAudio();
    animateButtonPress();
    channelNumber += 1;
    const nextVideo = pullNextRandomVideo();
    tuneVideo(nextVideo, { immediate: false, playFx: true });
  }

  // Event Listeners (Mouse on TV button + Keyboard forward keys ONLY)
  nextChannelBtn.addEventListener('click', () => {
    goToNextChannel();
  });

  const FORWARD_KEYS = new Set([
    'ArrowRight',
    'ArrowUp',
    'Space',
    'Enter',
    'PageUp',
    'KeyN',
    'KeyD',
    'KeyW',
    'Equal',
    'NumpadAdd',
  ]);

  const BLOCKED_SCROLL_KEYS = new Set([
    'Space',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'PageUp',
    'PageDown',
  ]);

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (BLOCKED_SCROLL_KEYS.has(event.code)) {
      event.preventDefault();
    }

    if (event.repeat) return;

    const isForwardKey = FORWARD_KEYS.has(event.code) || event.key === '+';
    if (isForwardKey) {
      if (
        document.activeElement === nextChannelBtn &&
        (event.code === 'Space' || event.code === 'Enter')
      ) {
        event.preventDefault();
      }
      goToNextChannel();
    }
  });

  // Live clock & broadcast progress bar ticker
  updateClock();
  setInterval(() => {
    updateClock();
    if (videoHasStartedPlaying && player && isPlayerReady && typeof player.getCurrentTime === 'function') {
      try {
        const cur = player.getCurrentTime();
        const dur = player.getDuration() || activeDuration;
        if (dur > 0) {
          activeDuration = dur;
          updateProgressUI(cur, dur);
        }
      } catch (_) {}
    }
  }, 500);

  // Start prefetching random YouTube videos immediately on page load
  const initialPrefetchPromise = fetchMoreRandomVideos(6);
  showStatic();
  updateChannelUI(channelNumber, null, 0);

  function waitForInitialBatch(maxWaitMs = 2400) {
    return Promise.race([
      initialPrefetchPromise,
      new Promise((resolve) => setTimeout(resolve, maxWaitMs)),
    ]);
  }

  // YouTube IFrame API Setup
  window.onYouTubeIframeAPIReady = async function onYouTubeIframeAPIReady() {
    if (!currentVideo) {
      await waitForInitialBatch(2400);
    }

    if (!currentVideo) {
      currentVideo = pullNextRandomVideo();
      activeDuration = currentVideo.duration;
      activeStartSeconds = getRandomStartSeconds(currentVideo.duration);
      updateChannelUI(channelNumber, currentVideo, activeStartSeconds);
    }

    bootVideoId = currentVideo.videoId;

    const playerVars = {
      autoplay: 1,
      mute: isAudioUnlocked ? 0 : 1,
      controls: 0,
      disablekb: 1,
      fs: 0,
      rel: 0,
      iv_load_policy: 3,
      modestbranding: 1,
      playsinline: 1,
      start: activeStartSeconds,
    };

    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      playerVars.origin = window.location.origin;
    }

    player = new window.YT.Player('yt-player', {
      videoId: currentVideo.videoId,
      playerVars,
      events: {
        onReady: (event) => {
          isPlayerReady = true;
          const myToken = tuneToken;

          // If user already surfed to another video while YT iframe was mounting
          if (currentVideo && currentVideo.videoId !== bootVideoId) {
            tuneVideo(currentVideo, { immediate: true, playFx: false });
            return;
          }

          if (!isAudioUnlocked) {
            muteHint.hidden = false;
            event.target.mute();
          } else {
            event.target.unMute();
            event.target.setVolume(100);
          }

          staticMinTimer = setTimeout(() => {
            if (myToken !== tuneToken) return;
            staticMinElapsed = true;
            maybeRevealBroadcast();
          }, 550);

          armPlaybackWatchdog(myToken);

          event.target.playVideo();
        },
        onStateChange: (event) => {
          const YTState = window.YT.PlayerState;

          if (event.data === YTState.PLAYING) {
            videoHasStartedPlaying = true;
            try {
              const realDur = player.getDuration();
              if (realDur && realDur > 0) {
                activeDuration = realDur;
                updateProgressUI(player.getCurrentTime(), realDur);
              }
            } catch (_) {}
            if (staticVisible) {
              schedulePostPlayReveal(tuneToken);
            } else {
              postPlayDelayElapsed = true;
              maybeRevealBroadcast();
            }
          } else if (event.data === YTState.BUFFERING) {
            if (staticVisible) {
              clearTimeout(postPlayRevealTimer);
              postPlayDelayElapsed = false;
            }
          } else if (event.data === YTState.PAUSED) {
            // Never let YouTube pause overlay appear; resume behind static
            showStatic();
            videoHasStartedPlaying = false;
            postPlayDelayElapsed = false;
            try {
              player.playVideo();
            } catch (_) {}
          } else if (event.data === YTState.CUED) {
            try {
              player.playVideo();
            } catch (_) {}
          } else if (event.data === YTState.ENDED) {
            // Keep broadcast alive: jump to a fresh random timestamp
            const newStart = getRandomStartSeconds(activeDuration);
            activeStartSeconds = newStart;
            videoHasStartedPlaying = false;
            postPlayDelayElapsed = false;
            showStatic();
            triggerZapFlash();
            setTimeout(() => {
              if (player && isPlayerReady) {
                player.seekTo(newStart, true);
                player.playVideo();
              }
            }, 260);
          }
        },
        onError: () => {
          recoverWithAnotherRandomVideo(tuneToken);
        },
      },
    });
  };

  // Inject YouTube IFrame Player API script
  const ytScript = document.createElement('script');
  ytScript.src = 'https://www.youtube.com/iframe_api';
  ytScript.async = true;
  document.head.appendChild(ytScript);
})();
