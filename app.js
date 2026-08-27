import{generateId,validateJar,validateDeposit,calculateSavedAmount,calculateProgressPercent,deriveStatus,truncateHistory,normalizePersistedData}from'./core.js';
const STORAGE_KEY='nest_egg_v1';
let state={jars:[]};
function formatCurrency(a){return'$'+(Number(a)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});}
function formatDate(d){if(!d)return'';const p=String(d).split('-');const t=p.length===3?new Date(Number(p[0]),Number(p[1])-1,Number(p[2])):new Date(d);return isNaN(t.getTime())?d:t.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
function getTodayString(){const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function loadState(){state=normalizePersistedData(localStorage.getItem(STORAGE_KEY));}
function saveState(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
const statTotalSaved=document.getElementById('stat-total-saved');
const statActiveGoals=document.getElementById('stat-active-goals');
const statReachedGoals=document.getElementById('stat-reached-goals');
const jarGrid=document.getElementById('jar-grid');
const emptyState=document.getElementById('empty-state');
const newJarModal=document.getElementById('new-jar-modal');
const newJarForm=document.getElementById('new-jar-form');
const jarNameInput=document.getElementById('jar-name');
const jarTargetInput=document.getElementById('jar-target');
const jarEmojiInput=document.getElementById('jar-emoji');
const jarNameError=document.getElementById('jar-name-error');
const jarTargetError=document.getElementById('jar-target-error');
const depositModal=document.getElementById('deposit-modal');
const depositForm=document.getElementById('deposit-form');
const depositJarIdInput=document.getElementById('deposit-jar-id');
const depositModalTitle=document.getElementById('deposit-modal-title');
const depositAmountInput=document.getElementById('deposit-amount');
const depositNoteInput=document.getElementById('deposit-note');
const depositAmountError=document.getElementById('deposit-amount-error');
const deleteModal=document.getElementById('delete-modal');
const deleteJarIdInput=document.getElementById('delete-jar-id');
const deleteJarNameEl=document.getElementById('delete-jar-name');
const confirmDeleteBtn=document.getElementById('confirm-delete-btn');

function openModal(m,f){typeof m.showModal==='function'?m.showModal():m.setAttribute('open','');if(f)setTimeout(()=>f.focus(),50);}
function closeModal(m){typeof m.close==='function'?m.close():m.removeAttribute('open');}
function clearErrors(){
  if(jarNameError)jarNameError.textContent='';
  if(jarTargetError)jarTargetError.textContent='';
  if(depositAmountError)depositAmountError.textContent='';
  if(jarNameInput)jarNameInput.setAttribute('aria-invalid','false');
  if(jarTargetInput)jarTargetInput.setAttribute('aria-invalid','false');
  if(depositAmountInput)depositAmountInput.setAttribute('aria-invalid','false');
}

function renderSummary(){
  let totalSaved=0,activeCount=0,reachedCount=0;
  state.jars.forEach(j=>{
    const s=calculateSavedAmount(j.deposits);
    totalSaved+=s;
    deriveStatus(s,j.target)==='Reached 🎉'?reachedCount++:activeCount++;
  });
  if(statTotalSaved)statTotalSaved.textContent=formatCurrency(totalSaved);
  if(statActiveGoals)statActiveGoals.textContent=String(activeCount);
  if(statReachedGoals)statReachedGoals.textContent=String(reachedCount);
}

function createJarCard(jar){
  const saved=calculateSavedAmount(jar.deposits);
  const progress=calculateProgressPercent(saved,jar.target);
  const status=deriveStatus(saved,jar.target);
  const remaining=Math.max(0,jar.target-saved);

  const card=document.createElement('div');
  card.className='jar-card'+(status==='Reached 🎉'?' reached':'');

  const header=document.createElement('div');
  header.className='jar-header';
  const titleGroup=document.createElement('div');
  titleGroup.className='jar-title-group';
  const emojiSpan=document.createElement('span');
  emojiSpan.className='jar-emoji';
  emojiSpan.textContent=jar.emoji||'🫙';
  const nameEl=document.createElement('h3');
  nameEl.className='jar-name';
  nameEl.textContent=jar.name;
  titleGroup.append(emojiSpan,nameEl);

  const badge=document.createElement('span');
  badge.className='jar-badge '+(status==='Not Started'?'badge-not-started':status==='In Progress'?'badge-in-progress':'badge-reached');
  badge.textContent=status;
  header.append(titleGroup,badge);

  const visualContainer=document.createElement('div');
  visualContainer.className='jar-visual-container';
  const jarVisual=document.createElement('div');
  jarVisual.className='jar-visual';
  const jarLid=document.createElement('div');jarLid.className='jar-lid';
  const jarNeck=document.createElement('div');jarNeck.className='jar-neck';
  const jarBody=document.createElement('div');jarBody.className='jar-body';
  const jarLiquid=document.createElement('div');
  jarLiquid.className='jar-liquid';
  jarLiquid.style.setProperty('--fill',`${progress}%`);
  const jarLiquidSurface=document.createElement('div');
  jarLiquidSurface.className='jar-liquid-surface';
  jarLiquid.appendChild(jarLiquidSurface);
  const percentLabel=document.createElement('span');
  percentLabel.className='jar-percent-label';
  percentLabel.textContent=`${progress}%`;
  jarBody.append(jarLiquid,percentLabel);
  jarVisual.append(jarLid,jarNeck,jarBody);
  visualContainer.appendChild(jarVisual);

  const financials=document.createElement('div');
  financials.className='jar-financials';
  const amounts=document.createElement('div');
  amounts.className='jar-amounts';
  const savedSpan=document.createElement('span');
  savedSpan.className='amount-saved';
  savedSpan.textContent=formatCurrency(saved);
  const targetSpan=document.createElement('span');
  targetSpan.className='amount-target';
  targetSpan.textContent=`of ${formatCurrency(jar.target)}`;
  amounts.append(savedSpan,targetSpan);
  const remainingEl=document.createElement('div');
  remainingEl.className='amount-remaining';
  remainingEl.textContent=status==='Reached 🎉'?'Goal reached!':`${formatCurrency(remaining)} remaining`;
  financials.append(amounts,remainingEl);

  const historySec=document.createElement('div');
  historySec.className='jar-history';
  const historyTitle=document.createElement('div');
  historyTitle.className='history-title';
  historyTitle.textContent='Recent Deposits';
  historySec.appendChild(historyTitle);

  const recentDeposits=truncateHistory(jar.deposits,5);
  if(!recentDeposits.length){
    const emptyHistory=document.createElement('div');
    emptyHistory.className='history-empty';
    emptyHistory.textContent='No deposits yet';
    historySec.appendChild(emptyHistory);
  }else{
    const list=document.createElement('ul');
    list.className='history-list';
    recentDeposits.forEach(dep=>{
      const item=document.createElement('li');
      item.className='history-item';
      const info=document.createElement('div');
      info.className='history-item-info';
      const dateEl=document.createElement('span');
      dateEl.className='history-item-date';
      dateEl.textContent=formatDate(dep.date);
      info.appendChild(dateEl);
      if(dep.note){
        const noteEl=document.createElement('span');
        noteEl.className='history-item-note';
        noteEl.textContent=dep.note;
        info.appendChild(noteEl);
      }
      const amtEl=document.createElement('span');
      amtEl.className='history-item-amount';
      amtEl.textContent=`+${formatCurrency(dep.amount)}`;
      item.append(info,amtEl);
      list.appendChild(item);
    });
    historySec.appendChild(list);
  }

  const actions=document.createElement('div');
  actions.className='jar-actions';
  const depositBtn=document.createElement('button');
  depositBtn.type='button';
  depositBtn.className='btn btn-primary btn-sm';
  depositBtn.textContent='+ Deposit';
  depositBtn.addEventListener('click',()=>{
    depositJarIdInput.value=jar.id;
    if(depositModalTitle)depositModalTitle.textContent=`Add Deposit to ${jar.name}`;
    depositForm.reset();
    clearErrors();
    openModal(depositModal,depositAmountInput);
  });

  const deleteBtn=document.createElement('button');
  deleteBtn.type='button';
  deleteBtn.className='btn btn-secondary btn-sm';
  deleteBtn.textContent='Delete';
  deleteBtn.addEventListener('click',()=>{
    deleteJarIdInput.value=jar.id;
    if(deleteJarNameEl)deleteJarNameEl.textContent=jar.name;
    openModal(deleteModal,confirmDeleteBtn);
  });

  actions.append(depositBtn,deleteBtn);
  card.append(header,visualContainer,financials,historySec,actions);
  return card;
}

function renderJars(){
  if(!jarGrid||!emptyState)return;
  jarGrid.innerHTML='';
  if(!state.jars.length){
    emptyState.classList.remove('hidden');
    jarGrid.style.display='none';
  }else{
    emptyState.classList.add('hidden');
    jarGrid.style.display='grid';
    state.jars.forEach(jar=>jarGrid.appendChild(createJarCard(jar)));
  }
}

function render(){renderSummary();renderJars();}

function initEvents(){
  const btnOpenNewJar=document.getElementById('btn-open-new-jar');
  if(btnOpenNewJar){
    btnOpenNewJar.addEventListener('click',()=>{
      newJarForm.reset();
      clearErrors();
      openModal(newJarModal,jarNameInput);
    });
  }

  document.querySelectorAll('.btn-trigger-empty-jar').forEach(btn=>{
    btn.addEventListener('click',()=>{
      newJarForm.reset();
      clearErrors();
      openModal(newJarModal,jarNameInput);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const targetModal=document.getElementById(btn.getAttribute('data-close-modal'));
      if(targetModal)closeModal(targetModal);
    });
  });

  [newJarModal,depositModal,deleteModal].forEach(modal=>{
    if(!modal)return;
    modal.addEventListener('click',e=>{if(e.target===modal)closeModal(modal);});
    modal.addEventListener('cancel',()=>clearErrors());
  });

  if(newJarForm){
    newJarForm.addEventListener('submit',e=>{
      e.preventDefault();
      clearErrors();
      const name=jarNameInput.value.trim();
      const targetVal=jarTargetInput.value;
      const target=parseFloat(targetVal);
      const emoji=jarEmojiInput.value.trim()||'🫙';
      const validation=validateJar({name,target:targetVal});
      if(!validation.valid){
        if(validation.errors.name&&jarNameError){
          jarNameError.textContent=validation.errors.name;
          if(jarNameInput)jarNameInput.setAttribute('aria-invalid','true');
        }
        if(validation.errors.target&&jarTargetError){
          jarTargetError.textContent=validation.errors.target;
          if(jarTargetInput)jarTargetInput.setAttribute('aria-invalid','true');
        }
        return;
      }
      state.jars.push({id:generateId(),name,target,emoji,deposits:[]});
      saveState();
      closeModal(newJarModal);
      render();
    });
  }

  if(depositForm){
    depositForm.addEventListener('submit',e=>{
      e.preventDefault();
      clearErrors();
      const jarId=depositJarIdInput.value;
      const amountVal=depositAmountInput.value;
      const amount=parseFloat(amountVal);
      const note=depositNoteInput?depositNoteInput.value.trim():'';
      const validation=validateDeposit({amount:amountVal});
      if(!validation.valid){
        if(validation.errors.amount&&depositAmountError){
          depositAmountError.textContent=validation.errors.amount;
          if(depositAmountInput)depositAmountInput.setAttribute('aria-invalid','true');
        }
        return;
      }
      const jar=state.jars.find(j=>j.id===jarId);
      if(!jar){closeModal(depositModal);return;}
      jar.deposits.push({id:generateId(),amount,date:getTodayString(),note});
      saveState();
      closeModal(depositModal);
      render();
    });
  }

  if(confirmDeleteBtn){
    confirmDeleteBtn.addEventListener('click',()=>{
      state.jars=state.jars.filter(j=>j.id!==deleteJarIdInput.value);
      saveState();
      closeModal(deleteModal);
      render();
    });
  }
}

function init(){loadState();initEvents();render();}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}
