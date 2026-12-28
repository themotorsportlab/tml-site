/* Our Work: original productions, longest first */
READY.then(()=>{$('#workgrid').innerHTML=selectedWork(5).map(workCard).join('');reveal()});
