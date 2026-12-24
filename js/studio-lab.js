(() => {
  const lab=document.querySelector('#live-example');
  const $=selector=>lab.querySelector(selector);
  const rounds=[
    {charge:18,inclusive:false,hint:'A bateria está em 18%. O sinal < significa “menor que”.'},
    {charge:25,inclusive:false,hint:'Agora a carga está em 25%. O que acontece quando os dois números são iguais?'},
    {charge:25,inclusive:true,hint:'A carga continua em 25%. Desta vez, trocamos < por <=, que também aceita a igualdade.'}
  ];
  const texts={battery:'Bateria',storage:'Espaço livre'};
  const choices=[...lab.querySelectorAll('[data-choice]')];
  const steps=[...lab.querySelectorAll('.steps i')];
  const lines=lab.querySelectorAll('[data-line]');
  const advance=$('#advance'), reset=$('#reset-test'), name=$('#nome');
  const explanation=$('#explanation'), level=$('#level');
  const results=[];
  let charge,inclusive;

  function branch(){
    return (inclusive ? charge<=25 : charge<25)?'battery':'storage';
  }
  function updateName(){
    name.style.setProperty('--field-size',(name.value.length+1)+'ch');
    $('#answer').textContent='Modelo '+name.value;
  }
  function updateCode(reveal){
    $('#percent').textContent=charge;
    $('#operator').textContent=inclusive?'<=':'<';
    $('#charge-display').textContent=charge+'%';
    lab.style.setProperty('--charge',charge/100);
    level.setAttribute('aria-valuetext',charge+'%');
    for(const line of lines)line.classList.toggle('executed',reveal && line.dataset.line===branch());
    $('#printed').hidden=!reveal;
    $('#printed').textContent=reveal?texts[branch()]:'';
  }
  function progress(){
    steps.forEach((node,i)=>{
      node.className=i<results.length?(results[i]?'right':'miss'):i===results.length && advance.hidden?'current':'';
    });
  }
  function message(title,detail,state){
    const strong=document.createElement('strong');
    strong.textContent=title;
    explanation.dataset.state=state;
    explanation.replaceChildren(strong,document.createTextNode(detail));
  }
  function round(){
    const index=results.length;
    ({charge,inclusive}=rounds[index]);
    $('#round').textContent='Rodada '+(index+1)+' de '+rounds.length;
    $('#question').textContent='Qual teste aparece na saída?';
    $('#scenario').textContent=rounds[index].hint;
    $('#sandbox').hidden=advance.hidden=true;
    $('#choices').hidden=false;
    for(const choice of choices){
      choice.disabled=false;
      delete choice.dataset.result;
    }
    explanation.replaceChildren();
    progress();
    updateCode(false);
  }
  function check(event){
    if(!advance.hidden || results.length>=rounds.length)return;
    const selected=event.currentTarget;
    const expected=branch();
    const correct=selected.dataset.choice===expected;
    results.push(correct);
    for(const choice of choices){
      choice.disabled=true;
      if(choice.dataset.choice===expected)choice.dataset.result='right';
      else if(choice===selected)choice.dataset.result='miss';
    }
    updateCode(true);
    const reason=[
      '18 é menor que 25. O programa entra no bloco do if e mostra “Bateria”.',
      '25 é igual a 25. A condição com < é falsa, então o programa segue pelo else e mostra “Espaço livre”.',
      'O operador <= inclui o próprio limite. Agora 25 atende à condição e o programa mostra “Bateria”.'
    ][results.length-1];
    message(correct?'Acertou!':'Confira a condição.',reason,correct?'right':'miss');
    advance.textContent=results.length===rounds.length?'Ver resultado':'Próxima rodada';
    advance.hidden=false;
    progress();
    advance.focus({preventScroll:true});
    if(advance.getBoundingClientRect().bottom>innerHeight)advance.scrollIntoView({block:'nearest'});
  }
  function explore(){
    charge=level.valueAsNumber;
    updateCode(true);
    $('#compare').textContent=inclusive?'Usar <':'Usar <=';
    message('Saída simulada · '+texts[branch()],charge+' '+(inclusive?'<=':'<')+' 25 é '+(branch()==='battery'?'verdadeiro. O programa segue pelo if.':'falso. O programa segue pelo else.'),'explore');
  }
  function finish(){
    const score=results.filter(Boolean).length;
    $('#round').textContent='Resultado';
    $('#question').textContent=score+' de 3 '+(score===1?'acerto':'acertos');
    const summary=score===3?'Você acertou todas as condições.':!results[1]||!results[2]?'Compare < e <= com a carga em 25%. Só o segundo inclui a igualdade.':'Abaixo de 25%, os dois operadores levam ao teste de bateria.';
    $('#scenario').textContent=summary+' Agora mude a carga e o operador para comparar as saídas.';
    $('#choices').hidden=advance.hidden=true;
    $('#sandbox').hidden=false;
    level.value=charge;
    explore();
  }
  name.readOnly=false;
  name.addEventListener('input',updateName);
  for(const choice of choices)choice.addEventListener('click',check);
  advance.addEventListener('click',()=>{
    if(results.length===rounds.length)finish();
    else round();
    $('#question').focus({preventScroll:true});
    lab.querySelector('.lab-grid').scrollIntoView({block:'nearest'});
  });
  reset.addEventListener('click',()=>{
    results.length=0;
    name.value=name.defaultValue;
    updateName();
    round();
    $('#question').focus({preventScroll:true});
    lab.querySelector('.lab-grid').scrollIntoView({block:'nearest'});
  });
  level.addEventListener('input',explore);
  $('#compare').addEventListener('click',()=>{inclusive=!inclusive;explore()});
  updateName();
  round();
  reset.hidden=$('.exercise').hidden=false;
})();
