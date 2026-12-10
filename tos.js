(function(){
  try{
    if(localStorage.getItem('iks-tos-accepted') === 'yes') return;
  }catch(e){
    // localStorage unavailable; show the gate every time rather than skip it
  }

  var dialog = document.createElement('dialog');
  dialog.className = 'confirm';
  dialog.id = 'tos-gate';
  dialog.innerHTML =
    '<div class="inner">' +
      '<h3>Before you continue</h3>' +
      '<p>Iron Key Syndicate is a general-purpose software company. Our tools are not made for, marketed to, or built for use on school-managed devices.</p>' +
      '<p>By continuing, you agree that:</p>' +
      '<ul class="steps">' +
        '<li>You use these tools entirely at your own risk.</li>' +
        '<li>You are responsible for following your school\u2019s, employer\u2019s, or organization\u2019s rules and acceptable use policy.</li>' +
        '<li>Iron Key Syndicate is not responsible for any consequences of using these tools on a device or network you do not control.</li>' +
      '</ul>' +
      '<div class="dialog-btns">' +
        '<a class="btn alt" id="tos-decline" href="https://www.google.com">Leave this site</a>' +
        '<button type="button" class="btn" id="tos-accept">I understand and accept</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(dialog);

  dialog.addEventListener('cancel', function(e){ e.preventDefault(); });

  document.getElementById('tos-accept').addEventListener('click', function(){
    try{ localStorage.setItem('iks-tos-accepted', 'yes'); }catch(e){}
    dialog.close();
    dialog.remove();
  });

  if(typeof dialog.showModal === 'function'){
    dialog.showModal();
  }
})();
