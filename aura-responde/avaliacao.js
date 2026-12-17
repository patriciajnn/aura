(() => {
  const el = id => document.getElementById(id);
  const form = el('eval-form');
  const steps = [...form.querySelectorAll('[data-eval]')];
  const firstQuestionIndex = steps.findIndex(step => step.dataset.eval === 'tools');
  const reviewIndex = steps.length - 1;
  const dataTypesIndex = steps.findIndex(step => step.dataset.eval === 'types');
  const questionProgress = el('eval-question-progress');
  for (const step of steps.slice(firstQuestionIndex, reviewIndex)) {
    step.querySelector('legend').setAttribute('aria-describedby', questionProgress.id);
  }
  const reviewLabels = {
    identity: 'Dados do projeto',
    tools: 'Ferramentas utilizadas',
    audience: 'Público do projeto',
    data: 'Uso de informações de planilhas, arquivos ou sistemas',
    types: 'Tipos de informação',
    outside: 'Uso fora do ambiente controlado pela RD Saúde',
    human: 'Recomendações ou decisões sem revisão humana',
    legal: 'Obrigação legal ou do setor'
  };
  const projects = savedPreviewProjects;
  const scenarioOptions = [...document.querySelectorAll('.user-account-menu [data-aura-scenario]')];
  const requestedScenario = new URLSearchParams(location.search).get('cenario');
  const activeScenario = scenarioOptions.find(option => option.dataset.auraScenario === requestedScenario) || scenarioOptions[0];
  const scenario = activeScenario.dataset.auraScenario;
  scenarioOptions.forEach(option => option.setAttribute('aria-checked', String(option === activeScenario)));
  if (scenario === 'pendentes' || scenario === 'liberados') {
    projects.set('INI-1038', {title: 'Consulta de materiais da equipe', description: 'Localizar materiais internos.', tools: [], approved: true});
  }
  const projectReturn = scenario === 'pendentes' || scenario === 'projeto-unico';
  if (projectReturn) {
    projects.set('INI-1037', {title: 'Atas e ações de reuniões no Teams', description: 'Preparar atas com decisões e responsáveis.', tools: ['Microsoft 365 Copilot']});
  }
  if (scenario === 'pendentes') {
    projects.set('INI-1040', {title: 'Resumo de reuniões operacionais', description: 'Resumir os próximos passos das reuniões.', tools: []});
  }
  const denied = scenario === 'licenca-reprovada';
  const multipleUpdates = scenario === 'varias-novidades';
  const committeeScheduled = scenario === 'comite-agendado';
  const committeeApproved = scenario === 'comite-liberou';
  const licenseScenario = multipleUpdates || denied || scenario === 'licencas-pendentes' || scenario === 'licencas-parciais';
  if (licenseScenario) {
    projects.set('INI-1037', {
      title: 'Atas e ações de reuniões no Teams',
      description: 'Preparar atas com decisões e responsáveis.',
      tools: denied ? ['Microsoft 365 Copilot'] : ['Microsoft 365 Copilot', 'Ferramenta de exemplo A']
    });
  }
  if (scenario === 'licencas-existentes') {
    licenseStates.set('Microsoft 365 Copilot', {active: true});
    licenseStates.set('Ferramenta de exemplo A', {code: 'LIC-10481'});
  } else if (licenseScenario && !denied) {
    for (const tool of projects.get('INI-1037').tools) {
      const approved = tool === 'Microsoft 365 Copilot' && scenario !== 'licencas-pendentes';
      licenseStates.set(tool, {approved, code: 'LIC-10481'});
    }
  }
  if (multipleUpdates) {
    projects.set('INI-1038', {title: 'Consulta de materiais da equipe', description: 'Localizar materiais internos.', tools: [], approved: true});
  }
  const pendingProjects = () => [...projects].filter(([, project]) => !project.approved && !project.inReview);
  const projectCount = count => count + (count === 1 ? ' projeto cadastrado' : ' projetos cadastrados');
  const chooseProjectCopy = {
    context: el('choose-project-context').textContent,
    hint: el('choose-project-hint').textContent
  };
  function updateMainMenuOrder() {
    const registrationButton = el('open-registration');
    const releaseButton = el('open-evaluation');
    if (pendingProjects().length) {
      registrationButton.before(releaseButton);
    } else {
      releaseButton.before(registrationButton);
    }
  }
  updateMainMenuOrder();
  const greetings = {
    primeiro: 'Olá! Sou a Aura, assistente da área de IA da RD Saúde. Como posso ajudar você hoje?',
    'retorno-sem-projetos': 'Que bom ter você de volta! Posso ajudar você com um projeto ou uma dúvida sobre IA.',
    'licencas-existentes': 'Que bom ter você de volta! Você já tem uma licença ativa do Microsoft 365 Copilot. Seu pedido LIC-10481 para a Ferramenta de exemplo A ainda aguarda aprovação. Como posso ajudar você hoje?',
    liberados: 'Que bom ter você de volta! Seus projetos cadastrados já estão liberados para uso. Como posso ajudar você agora?'
  };
  const returningProjects = projectReturn ? pendingProjects() : [];
  if (returningProjects.length) {
    const message = el('returning-projects-message');
    if (returningProjects.length === 1) {
      const [id, project] = returningProjects[0];
      message.append('Que bom ter você de volta! Você cadastrou o projeto ', projectReference(project.title, id),
        '. Se ele já estiver pronto, posso ajudar você a solicitar uma avaliação para uso.');
      const action = el('returning-welcome').querySelector('[data-menu-action="resume"]');
      action.querySelector('small').textContent = 'Confira os dados do seu projeto e responda a algumas perguntas para o Comitê de IA avaliá-lo.';
    } else {
      message.textContent = 'Que bom ter você de volta! Você tem ' + projectCount(returningProjects.length) + '. Se algum deles já estiver pronto, posso ajudar você a solicitar uma avaliação para uso.';
    }
    el('welcome-message').closest('.reply').hidden = true;
    el('returning-welcome').hidden = false;
  } else if (committeeScheduled || committeeApproved) {
    const projectCode = 'INI-1038';
    const projectTitle = 'Consulta de materiais da equipe';
    projects.set(projectCode, {
      title: projectTitle,
      description: 'Localizar materiais internos.',
      tools: [],
      approved: committeeApproved,
      inReview: committeeScheduled
    });
    const status = committeeApproved ? 'Projeto liberado para uso' : 'Reunião agendada com o Comitê de IA';
    const heading = document.createElement('strong');
    heading.textContent = status;
    const intro = document.createElement('p');
    const details = document.createElement('p');
    const next = document.createElement('p');
    if (committeeScheduled) {
      intro.append('Agendei uma reunião para o Comitê de IA avaliar os riscos do projeto ',
        projectReference(projectTitle, projectCode), '.');
      details.textContent = '18 de dezembro de 2026, das 14h às 14h30 (horário de Brasília), pelo Microsoft Teams.';
      next.textContent = 'Consulte o convite no seu calendário. Aguarde a liberação do Comitê antes de disponibilizar o projeto.';
    } else {
      intro.append('O Comitê de IA concluiu a avaliação e liberou o projeto ',
        projectReference(projectTitle, projectCode), ' para uso.');
      next.textContent = 'Você já pode disponibilizá-lo ao público indicado no pedido de avaliação.';
    }
    const update = el('return-update');
    const title = document.createElement('p');
    title.append(heading);
    const bubble = update.querySelector('.bubble');
    bubble.append(title, intro);
    if (committeeScheduled) bubble.append(details);
    bubble.append(next);
    update.hidden = false;
    el('welcome-message').textContent = 'O que você gostaria de fazer agora?';

    const notification = document.querySelector('.sidebar-notification-list li:last-child');
    notification.querySelector('h3').textContent = status;
    notification.querySelector('.sidebar-notification-description').textContent =
      committeeScheduled
        ? 'Reunião para avaliar o projeto ' + projectReference(projectTitle, projectCode).textContent + '. ' + details.textContent
        : intro.textContent + ' ' + next.textContent;
  } else if (licenseScenario) {
    const projectCode = 'INI-1037';
    const project = projects.get(projectCode);
    const partial = multipleUpdates || scenario === 'licencas-parciais';
    const intro = document.createElement('p');
    if (denied) {
      intro.append('Que bom ter você de volta! Recebi a resposta sobre seu pedido de licença para o projeto ', projectReference(project.title, projectCode), '.');
    } else {
      intro.append('Que bom ter você de volta! ', partial
        ? 'Tenho uma atualização sobre as licenças do projeto '
        : 'As duas licenças que você pediu para o projeto ');
      intro.append(projectReference(project.title, projectCode), partial ? '.' : ' ainda aguardam aprovação.');
    }
    const request = document.createElement('p');
    request.textContent = 'Pedido LIC-10481';
    const statuses = document.createElement('ul');
    for (const tool of project.tools) {
      const item = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = tool;
      const approved = partial && tool === 'Microsoft 365 Copilot';
      const status = denied ? 'licença reprovada' : approved ? 'licença aprovada' : 'aguardando aprovação';
      item.append(name, ' — ' + status);
      statuses.append(item);
    }
    const next = document.createElement('p');
    next.textContent = denied
      ? 'O pedido foi reprovado porque todas as licenças disponíveis já estão em uso. [explicacao sobre o que usuario pode fazer e se fizer sentido oferecer acoes aqui mesmo]'
      : 'Vou avisar você por aqui quando houver novidade. O sininho também vai sinalizar a novidade.';
    const update = el('return-update');
    update.querySelector('.bubble').append(intro, request, statuses, next);
    if (multipleUpdates) {
      intro.replaceChildren('Que bom ter você de volta! Tenho duas novidades desde a nossa última conversa.');
      const news = document.createElement('ul');
      news.className = 'return-updates';
      const license = document.createElement('li');
      license.append('A licença do Microsoft 365 Copilot foi aprovada para o projeto ', projectReference(project.title, projectCode), ' (pedido LIC-10481).');
      const release = document.createElement('li');
      release.append('O Comitê de IA liberou o projeto ', projectReference(projects.get('INI-1038').title, 'INI-1038'), ' para uso. Você já pode disponibilizá-lo para o público indicado.');
      next.textContent = 'A Ferramenta de exemplo A continua aguardando aprovação no mesmo pedido. Vou avisar você quando houver uma resposta.';
      news.append(license, release);
      update.querySelector('.bubble').replaceChildren(intro, news, next);
    }
    update.hidden = false;
    el('welcome-message').textContent = 'O que você gostaria de fazer agora?';
  } else {
    el('welcome-message').textContent = greetings[scenario] ?? greetings.primeiro;
  }
  let position = -1;
  let code = '';
  let loaded;
  let edit;

  const checked = name => [...form.querySelectorAll('input:checked')].filter(i => i.name === name).map(i => i.value);
  const toolsUsed = () => [...new Set([...checked('used'), ...el('additional-tools').value.split(',').map(s => s.trim()).filter(Boolean)])];
  const toolOptions = el('used-tools');
  for (const input of document.querySelectorAll('#license-form [name=tool]')) {
    const label = document.createElement('label');
    const option = document.createElement('input');
    Object.assign(option, {type: 'checkbox', name: 'used', value: input.value});
    label.append(option, input.value);
    toolOptions.append(label);
  }

  function addProjectButton(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(label);
    button.addEventListener('click', () => {
      if (button.disabled) return;
      const title = button.querySelector('strong') || button;
      el('pending-projects').hidden = true;
      archiveEvaluationStep();
      appendUserRequest(title.textContent.trim(), el('welcome'), el('evaluation'));
      onClick();
    });
    el('pending-projects').append(button);
    return button;
  }

  function projectReference(title, code, tagName = 'strong') {
    const reference = document.createElement(tagName);
    const codeLabel = document.createElement('span');
    codeLabel.className = 'project-code';
    codeLabel.textContent = '(' + code + ')';
    reference.append(title + ' ', codeLabel);
    return reference;
  }

  function selectProject(id, nextStep = 1, firstMessage, archive = true) {
    if (loaded !== id) {
      loaded = id;
      const project = projects.get(id);
      for (const step of steps.slice(1)) {
        for (const input of step.querySelectorAll('input')) input.checked = false;
      }
      el('eval-title').value = project.title;
      el('eval-description').value = project.description;
      el('additional-tools').value = '';
      for (const input of form.querySelectorAll('[name=used]')) input.checked = project.tools.includes(input.value);
      el('used-hint').textContent = project.tools.length
        ? 'Deixei marcadas as ferramentas para as quais você pediu licença. Ajuste a lista para incluir só as que você usou no projeto.'
        : 'Quero registrar as ferramentas que você usou. Se alguma estiver fora do catálogo, inclua o nome dela também.';
    }
    show(nextStep, {firstMessage, archive});
  }

  function start(resumeCode, firstMessage, returning) {
    form.reset();
    position = -1;
    form.hidden = false;
    loaded = undefined;
    code = '';
    edit = undefined;
    el('eval-receipt').hidden = true;
    const list = el('pending-projects');
    list.replaceChildren();
    const pending = pendingProjects();
    el('choose-project-context').textContent = returning
      ? 'Na última conversa, ficou pendente pedir a avaliação de ' + projectCount(pending.length) + '.'
      : chooseProjectCopy.context;
    el('choose-project-hint').textContent = returning
      ? 'A avaliação é feita um projeto por vez.'
      : chooseProjectCopy.hint;
    for (const [id, project] of pending) {
      const details = document.createElement('span');
      details.className = 'pending-project-details';
      const name = projectReference(project.title, id);
      const description = document.createElement('span');
      description.className = 'pending-project-description';
      description.textContent = project.description;
      details.append(name, description);
      addProjectButton(details, () => selectProject(id, 1, undefined, false));
    }
    if (returning && pending.length === 1) {
      selectProject(pending[0][0]);
      return;
    }
    if (resumeCode && projects.has(resumeCode) && !projects.get(resumeCode).approved && !projects.get(resumeCode).inReview) {
      selectProject(resumeCode, 2, firstMessage);
      return;
    }
    if (!list.children.length) {
      openFlow('registration', {forRelease: true, keepCurrentHistory: false});
      return;
    }
    const newProjectButton = addProjectButton('Outro projeto', () => openFlow('registration', {forRelease: true, keepCurrentHistory: false}));
    newProjectButton.classList.add('compact-action');
    show(0);
  }

  function archiveEvaluationStep(answer) {
    const entry = document.createElement('article');
    entry.className = 'reply evaluation-history';
    entry.setAttribute('aria-label', 'Aura');
    const avatar = form.parentElement.querySelector('.avatar').cloneNode(true);
    const bubble = document.createElement('div');
    bubble.className = 'bubble form-bubble';
    bubble.textContent = steps[position].querySelector('legend').textContent;
    entry.append(avatar, bubble);
    el('evaluation').before(entry);
    if (answer) appendUserRequest(answer, el('welcome'), el('evaluation'));
  }
  
  function renderReview() {
    const summary = el('eval-summary');
    summary.replaceChildren();
    for (const [index, step] of steps.entries()) {
      const key = step.dataset.eval;
      const label = reviewLabels[key];
      if (!label || (key === 'types' && checked('data')[0] !== 'Sim')) continue;

      const row = document.createElement('div');
      row.className = 'eval-summary-row';
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      if (key === 'identity') {
        const title = document.createElement('p');
        const titleLabel = document.createElement('b');
        titleLabel.textContent = 'Título:';
        title.append(titleLabel, ' ', projectReference(el('eval-title').value, loaded, 'span'));
        const description = document.createElement('p');
        const descriptionLabel = document.createElement('b');
        descriptionLabel.textContent = 'Descrição:';
        description.append(descriptionLabel, ' ', el('eval-description').value);
        detail.append(title, description);
      } else {
        detail.textContent = key === 'tools' ? toolsUsed().join(', ') : checked(key).join('; ');
      }
      const action = document.createElement('dd');
      action.className = 'eval-summary-action';
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Editar';
      button.setAttribute('aria-label', 'Editar: ' + label);
      button.addEventListener('click', () => editAnswer(index));
      action.append(button);
      row.append(term, detail, action);
      summary.append(row);
    }
  }

  function editAnswer(index) {
    const key = steps[index].dataset.eval;
    const fields = [...steps[index].querySelectorAll('input, textarea')];
    if (key === 'data') fields.push(...steps[dataTypesIndex].querySelectorAll('input'));
    edit = {
      usedData: checked('data')[0] === 'Sim',
      fields: fields.map(field => ({field, value: field.value, checked: field.checked}))
    };
    archiveEvaluationStep('Editar ' + reviewLabels[key].toLowerCase());
    show(index);
  }

  function returnToReview(cancelled = false) {
    if (cancelled) {
      for (const {field, value, checked} of edit.fields) {
        field.value = value;
        if (field instanceof HTMLInputElement) field.checked = checked;
      }
    }
    edit = undefined;
    show(reviewIndex, {archive: !cancelled});
  }

  function updateQuestionProgress(index) {
    questionProgress.hidden = index < firstQuestionIndex || index >= reviewIndex;
    if (questionProgress.hidden) return;

    const dataUse = checked('data')[0];
    const skipsDataTypes = Boolean(dataUse) && dataUse !== 'Sim';
    const longestPath = reviewIndex - firstQuestionIndex;
    const shortestPath = longestPath - 1;
    const total = dataUse ? (skipsDataTypes ? shortestPath : longestPath) : shortestPath + ' a ' + longestPath;
    const question = index - firstQuestionIndex + 1 - Number(skipsDataTypes && index > dataTypesIndex);
    questionProgress.textContent = 'Pergunta ' + question + ' de ' + total;
  }

  function show(index, {firstMessage, archive = true} = {}) {
    if (archive && position >= 0 && index > position) {
      const key = steps[position].dataset.eval;
      const answer = key === 'tools' ? toolsUsed() : checked(key);
      const confirmed = key === 'identity'
        ? el('eval-title').value + ' (' + loaded + '). ' + el('eval-description').value
        : new Intl.ListFormat('pt-BR').format(answer);
      archiveEvaluationStep(confirmed || el('eval-next').textContent);
    }
    if (index === 0) el('pending-projects').hidden = false;
    position = index;
    steps.forEach((step, i) => { step.hidden = step.disabled = i !== index; });
    updateQuestionProgress(index);
    const step = steps[index];
    el('eval-error').textContent = '';
    const isReview = index === reviewIndex;
    el('eval-back').hidden = index === 0 || isReview || (!edit && step.dataset.eval === 'identity' && el('pending-projects').childElementCount === 1);
    el('eval-back').textContent = edit ? 'Cancelar' : step.dataset.eval === 'identity' ? 'Escolher outro projeto' : 'Voltar';
    el('eval-next').hidden = index === 0;
    el('eval-next').textContent = isReview ? 'Enviar para avaliação' : edit ? 'Salvar alteração' : 'Continuar';
    if (isReview) renderReview();
    if (firstMessage) {
      const confirmation = firstMessage.querySelector('.bubble');
      confirmation.tabIndex = -1;
      revealChatMessage(firstMessage, confirmation, {instant: true, alignTop: true});
      animateChatMessage(form, 90);
    } else {
      revealChatMessage(form, step.querySelector('legend'), {alignTop: true, animate: false});
    }
  }

  function move(direction) {
    let index = position + direction;
    if (steps[index].dataset.eval === 'types' && checked('data')[0] !== 'Sim') index += direction;
    show(index);
  }

  function receipt() {
    archiveEvaluationStep('Enviar para avaliação');
    form.hidden = true;
    el('eval-receipt').hidden = false;
    const projectCode = code;
    const projectName = projects.get(projectCode).title;
    const confirmation = el('eval-receipt');
    const setOutcome = (status, message, approved) => {
      status.textContent = approved ? 'Projeto liberado para uso' : 'Projeto encaminhado ao Comitê de IA';
      message.replaceChildren(
        approved ? 'Recebi a confirmação de que você já pode disponibilizar ' : 'Encaminhei ',
        projectReference(projectName, projectCode),
        approved ? ' para o público informado.' : ' para análise. Aguarde o contato do Comitê de IA antes de disponibilizar o projeto.'
      );
      projects.get(projectCode).approved = approved;
      projects.get(projectCode).inReview = !approved;
    };
    setOutcome(el('eval-status'), el('eval-message'), false);
    const archived = archiveChatMessage(confirmation.closest('.reply'), el('welcome'), null);
    const alternate = archived.querySelector('button');
    alternate.disabled = false;
    alternate.addEventListener('click', () => {
      setOutcome(archived.querySelector('strong'), archived.querySelector('p'), !projects.get(projectCode).approved);
      updateMainMenuOrder();
    });
    openFlow('welcome', {keepCurrentHistory: false, confirmation: archived});
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const key = steps[position].dataset.eval;
    if (key === 'choose') return;
    const selection = checked(key);
    if (key === 'identity') {
      for (const input of [el('eval-title'), el('eval-description')]) input.value = input.value.trim();
      if (!form.reportValidity()) return;
    } else if (key !== 'review' && !(key === 'tools' ? toolsUsed().length : selection.length)) {
      el('eval-error').textContent = key === 'tools' ? 'Para eu registrar as ferramentas, selecione uma opção ou escreva o nome da que você usou.' : 'Para eu continuar, preciso que você escolha uma resposta.';
      return;
    }
    if (key === 'review') {
      code = loaded;
      projects.set(code, {...projects.get(code), title: el('eval-title').value, description: el('eval-description').value, tools: projects.get(code)?.tools || []});
      receipt();
      return;
    }
    if (edit) {
      if (key === 'data' && (selection[0] !== 'Sim' || !edit.usedData)) {
        for (const input of steps[dataTypesIndex].querySelectorAll('input')) input.checked = false;
        if (selection[0] === 'Sim') {
          archiveEvaluationStep(selection.join(', '));
          show(dataTypesIndex, {archive: false});
          return;
        }
      }
      returnToReview();
      return;
    }
    move(1);
  });
  el('eval-back').onclick = () => {
    archiveEvaluationStep(el('eval-back').textContent);
    if (edit) returnToReview(true);
    else move(-1);
  };
  function openFlow(flow, {idea, request, promptText, forRelease = false, resumeCode, returning = false, keepCurrentHistory = true, completed = false, confirmation} = {}) {
    const welcome = el('welcome');
    const active = ['registration', 'evaluation'].map(el).find(history => !history.hidden);
    if (active && keepCurrentHistory) {
      for (const message of active.children) {
        if (!message.hidden) {
          const archived = archiveChatMessage(message, welcome, active);
          if (completed || resumeCode) confirmation = archived;
        }
      }
    }
    if (!el('info-topics').hidden) archiveInfo();
    for (const id of ['registration', 'evaluation']) el(id).hidden = id !== flow;
    if (flow === 'evaluation' || flow === 'registration') welcome.append(el(flow));
    if (request) appendUserRequest(request);
    if (flow === 'info') openInfoTopics();
    syncMessageComposer();
    if (flow === 'evaluation') start(resumeCode, confirmation, returning);
    if (flow === 'registration') startRegistration(forRelease, idea);
    if (flow === 'welcome') {
      updateMainMenuOrder();
      showWelcomeOptions({instant: Boolean(active), confirmation, promptText});
    }
  }
  document.addEventListener('aura:registration-finished', event => {
    if (event.detail) {
      openFlow('evaluation', {resumeCode: event.detail});
    } else {
      openFlow('welcome', {completed: true});
    }
  });
  document.addEventListener('aura:open-flow', event => {
    const flow = event.detail.flow ?? event.detail;
    if (flow !== 'resume') {
      openFlow(flow, {idea: event.detail.idea, request: event.detail.request, promptText: event.detail.promptText});
      return;
    }
    if (!pendingProjects().length) {
      openFlow('welcome');
      return;
    }
    openFlow('evaluation', {returning: true});
  });
  if (scenario === 'fora-do-escopo') {
    messageInput.value = 'Quantos dias de férias ainda tenho?';
    messageForm.requestSubmit();
  }
})();
