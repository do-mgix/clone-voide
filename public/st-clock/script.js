const columns = 6;
const rows = 6;
const modules = [];

function createClock(){

 const container = document.getElementById('clock-container');

 // update layout css vars
 container.style.setProperty('--cols', columns);
 container.style.setProperty('--rows', rows);

 container.innerHTML = '';
 
 const totalModules = columns * rows;
 const fragment = document.createDocumentFragment();

 for (let i = 1; i <= totalModules; i++ ){
  const module = document.createElement('div');
  module.classList.add('module');	 

  const initialStatus = 0;
  module.setAttribute('data-status', initialStatus);
  fragment.appendChild(module);	 

  // salva array de modules com idexes	
  modules.push(module);	 
 }

 container.appendChild(fragment)	
}

function updateClock(){
 const now = new Date();
 
 // format to hh mm ss 
 const formatedTime = now.toLocaleTimeString('pt-BR', {
	 seconds: '2-digit',
	 minutes: '2-digit',
	 hours: '2-digit',
	 day: '2-digit', 
	 month: '2-digit',
	 year: 'numeric'
 });

 // update clock html tag
 document.getElementById("clock").textContent = formatedTime;

}

function updateAbacusClock(){
 const now = new Date();
 
 const y = now.getFullYear();
 const mo = now.getMonth();
 const d = now.getDate();
 const h = now.getHours();
 const m = now.getMinutes();
 const s = now.getSeconds();

 const maxDay = new Date(y, mo +1, 0).getDate();

 const sVal = Math.floor((s / 60) * rows);
 const mVal = Math.floor((m / 60) * rows);
 const hVal = Math.floor((h / 24) * rows);
 const dVal = Math.floor((d / maxDay) * rows);
 const moVal = Math.floor((mo / 12) * rows);
 
 const ce = Math.floor(y/100 % 10);
 const yceVal = Math.floor((ce)*100 /1000 *2 ) + (ce > 0 ? 3 : 0 );

 const de = Math.floor(y/10 % 10);
 const ydeVal = Math.floor((de)*10 /100 *2 ) + (de > 0 ? 1 : 0 );

 const mi = Math.floor(y/1000 % 10);
 const ymiVal = Math.floor((mi)*1000 /10000 *2 ) + (mi > 0 ? 5 : 0 );

 for ( let row = 1; row <= rows; row++ ){
  for ( let col = 1; col <= columns; col++ ){
   // alinhado ao array base 0:
   const index = (row - 1) * columns + (col - 1);
   let active = false;

   if ( row === 6 && col === sVal ) { active = true; } // seconds
   if ( row === 5 && col === mVal ) { active = true; } // minutes
   if ( row === 4 && col === hVal ) { active = true; } // hour
   if ( row === 3 && col === dVal ) { active = true; } // day
   if ( row === 2 && col === moVal ) { active = true; } // month
   if ( row === 1 && col === ymiVal ) { active = true; } // month
   if ( row === 1 && col === yceVal ) { active = true; } // month
   if ( row === 1 && col === ydeVal ) { active = true; } // month
   

   const status = active ? '1' : '0';	  

   if ( modules[index].getAttribute('data-status') !== status ) {
    modules[index].setAttribute('data-status', status );
   }	  
  } 
 }

 console.log(ydeVal, yceVal, ymiVal)
}

createClock();

// updates on start
updateClock();
updateAbacusClock();

// 1000ms - 1s clock update
setInterval(updateClock, 1000);
setInterval(updateAbacusClock, 1000);
