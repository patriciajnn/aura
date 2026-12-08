const savedPreviewProjects = new Map();
const panels = [...document.querySelectorAll('[data-panel]')];
const resultActions = document.querySelector('#result-actions');
const licenseActions = document.querySelector('#license-actions');
const projectForm = document.querySelector('#edit-project');
const titleField = document.querySelector('#project-title');
const descriptionField = document.querySelector('#project-description');

const licenseForm = document.querySelector('#license-form');
const licenseStates = new Map();
const copilot = 'Microsoft 365 Copilot';
let simulatedCopilotState;
const compareCopilot = document.querySelector('#preview-copilot-state');
function currentLicense(tool) {
  return tool === copilot && simulatedCopilotState !== undefined ? simulatedCopilotState : licenseStates.get(tool);
}
function licenseStatus(tool) {
  const state = currentLicense(tool);
  if (!state) return '';
  if (state.active) return 'Você já tem uma licença ativa.';
  if (state.approved) return 'Sua licença foi aprovada no pedido ' + state.code + '.';
  return 'Seu pedido ' + state.code + ' está aguardando aprovação.';
}

const toolFeedback = document.querySelector('#tool-feedback');

let nextProjectNumber = 1042;
let nextLicenseNumber = 10482;
let registrationCode;
let registrationForRelease = false;
let title = '';
let description = '';

const chatMessageAnimations = new WeakMap();

function animateChatMessage(message, delay = 0) {
  chatMessageAnimations.get(message)?.cancel();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const animation = message.animate([{opacity: 0}, {opacity: 1}], {
    duration: 180,
    delay,
    easing: 'ease-out',
    fill: 'backwards'
  });
  chatMessageAnimations.set(message, animation);
}

function revealChatMessage(message, focusTarget, {
  instant = false, animate = true, delay = 0, alignTop = false
} = {}) {
  chatMessageAnimations.get(message)?.cancel();
  const history = message.closest('.history');
  const inset = parseFloat(getComputedStyle(history).paddingTop);
  const reply = message.closest('.reply, .outgoing') || message;
  const messages = [...history.querySelectorAll('.reply, .outgoing')];
  const previous = messages.slice(0, messages.indexOf(reply)).reverse()
    .find(entry => entry.getClientRects().length);
  const replyTop = message.getBoundingClientRect().top;
  let anchorTop = replyTop;
  if (previous?.classList.contains('outgoing')) {
    // Reserve space for the start of the reply when the user's message is very long.
    const replySpace = Math.min(96, history.clientHeight / 3);
    anchorTop = Math.max(previous.getBoundingClientRect().top,
      replyTop - history.clientHeight + inset + replySpace);
  }
  const top = history.scrollTop + anchorTop - history.getBoundingClientRect().top - history.clientTop - inset;
  const previousSpace = parseFloat(history.style.getPropertyValue('--simulation-scroll-space')) || 0;
  const extraSpace = Math.ceil(top + history.clientHeight - history.scrollHeight + previousSpace);
  if (alignTop && extraSpace > 0) {
    history.style.setProperty('--simulation-scroll-space', extraSpace + 'px');
  } else {
    history.style.removeProperty('--simulation-scroll-space');
  }
  if (animate) animateChatMessage(message, delay);
  focusTarget.focus({preventScroll: true});
  history.scrollTo({
    top,
    behavior: instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  });
}

function allocateProjectCode() {
  return 'INI-' + nextProjectNumber++;
}

const defaultDescription = document.querySelector('#project-description-message p').textContent;
const recommendation = document.querySelector('[data-panel="license-offer"] .bubble p');
const defaultRecommendation = recommendation.cloneNode(true);
const copilotHint = licenseForm.querySelector('small');
const defaultCopilotHint = copilotHint.textContent;
let typedIdea = '';
let hasMatches = true;

function startRegistration(forRelease = false, idea = '') {
  typedIdea = idea;
  registrationForRelease = forRelease;
  for (const entry of document.querySelectorAll('#registration > [data-registration-history]')) entry.remove();
  document.querySelector('#project-start-prompt').textContent = forRelease
    ? 'Me conte o que seu projeto faz.'
    : 'Me conte sobre o projeto que você tem em mente. Pode começar com uma ideia inicial.';
  const words = normalizeRequest(typedIdea);
  const rules = /\b(regras? (?:de |do )?negocio|regras? (?:da|de uma) area|processos? de negocio)\b/.test(words);
  const scheduling = /\b(?:agend\w*|marcacao|marcar)\b.{0,45}\b(?:reuniao|reunioes)\b/.test(words);
  const meetings = !typedIdea || /\b(reuniao|reunioes|atas?)\b/.test(words);
  const group = rules ? 'rules' : scheduling ? 'scheduling' : meetings ? 'meetings' : '';
  const matches = [...document.querySelectorAll('#registration [data-panel="results"] [data-example]')];
  const visible = matches.filter(item => item.dataset.example === group);
  for (const item of matches) item.hidden = !visible.includes(item);
  hasMatches = !forRelease && visible.length > 0;
  document.querySelector('#back-to-similar-projects').hidden = !hasMatches;
  registrationCode = undefined;
  const intro = document.querySelector('#similar-projects-intro');
  if (typedIdea) {
    const idea = document.createElement('p');
    idea.textContent = 'Orientação para escrita livre: Ao detectar que o usuário tem uma ideia, Aura apresenta as ideias de projeto parecidas com a opcao de cadastro, faz mais perguntas sobre a ideia se necessário, e dá a opção de cadastrar nova ideia.';
    const other = document.createElement('p');
    other.textContent = 'Se não, entender o que ela quer fazer/saber e guia-la entre os temas que temos acesso.';
    intro.replaceChildren(idea, other);
  } else {
    intro.textContent = 'Encontrei ' + visible.length + ' projetos parecidos com o seu.';
  }
  document.querySelector('#similar-projects-choices').hidden = Boolean(typedIdea);
  intro.parentElement.querySelector('.project-list').hidden = Boolean(typedIdea);
  resultActions.hidden = Boolean(typedIdea);
  title = rules ? 'Mapeamento de regras de negócio' : scheduling ? 'Agendamento de reuniões' : meetings ? 'Organização das decisões das reuniões' : typedIdea.slice(0, 120);
  description = typedIdea || defaultDescription;
  const echo = document.querySelector('#project-description-message');
  echo.querySelector('p').textContent = description;
  document.querySelector('#project-detail-message').hidden = Boolean(typedIdea);
  recommendation.replaceChildren(...defaultRecommendation.cloneNode(true).childNodes);
  if (typedIdea) {
    recommendation.textContent = rules
      ? 'Para organizar as regras de negócio, recomendo o Microsoft 365 Copilot. Ele pode ajudar você a transformar anotações da área em uma primeira lista de regras para conferir com a equipe.'
      : 'Você pode escolher as ferramentas que vai usar neste projeto.';
  }
  const recommendCopilot = !typedIdea || rules;
  copilotHint.textContent = rules ? 'Recomendo para organizar as regras descritas pela equipe.' : defaultCopilotHint;
  copilotHint.hidden = !recommendCopilot;
  simulatedCopilotState = undefined;
  licenseForm.reset();
  renderLicenseOptions(recommendCopilot);
  toolFeedback.textContent = '';
  const step = typedIdea || hasMatches ? 'results' : 'review';
  const first = typedIdea ? step : 'describe';
  showStep(step, '', document.querySelector('[data-panel="' + first + '"]'));
}

compareCopilot.addEventListener('click', () => {
  simulatedCopilotState = currentLicense(copilot) ? null : licenseStates.get(copilot) || {active: true};
  renderLicenseOptions(true);
  compareCopilot.focus({preventScroll: true});
});

function renderLicenseOptions(recommendCopilot) {
  const copilotStatus = licenseStatus('Microsoft 365 Copilot');
  licenseActions.querySelector('[data-tools]').hidden = !recommendCopilot || Boolean(copilotStatus);
  recommendation.nextElementSibling.textContent = recommendCopilot && copilotStatus
    ? 'Microsoft 365 Copilot: ' + copilotStatus + ' Você precisa de outra ferramenta?'
    : 'Você precisa pedir alguma licença?';
  licenseActions.querySelector('[data-step="tool"]').textContent = recommendCopilot ? 'Escolher outras ferramentas' : 'Escolher ferramentas';
  compareCopilot.closest('.scenario-preview').hidden = !recommendCopilot;
  const original = licenseStates.get(copilot);
  compareCopilot.textContent = copilotStatus ? 'Ver cenário sem licença' : original && !original.active
    ? 'Ver cenário com pedido ' + (original.approved ? 'aprovado' : 'pendente')
    : 'Ver cenário com licença ativa';
  for (const input of licenseForm.querySelectorAll('[name=tool]')) {
    const state = currentLicense(input.value);
    input.disabled = Boolean(state);
    const copy = input.closest('label').querySelector('.tool-option-copy');
    copy.querySelector('[data-license-state]')?.remove();
    if (state) {
      input.checked = false;
      const note = document.createElement('span');
      note.dataset.licenseState = '';
      const badge = document.createElement('span');
      badge.className = 'license-state-label';
      badge.textContent = state.active ? 'Licença ativa' : state.approved ? 'Licença aprovada' : 'Aguardando aprovação';
      note.append(badge);
      if (state.code) note.append('Pedido ' + state.code);
      copy.append(note);
    }
  }
}

function showStep(step, tools = '', firstMessage) {
  syncMessageComposer();
  if (step === 'requested') {
    const code = 'LIC-' + nextLicenseNumber++;
    document.querySelector('#license-code').textContent = code;
    for (const tool of savedPreviewProjects.get(registrationCode).tools) licenseStates.set(tool, {code});
  }
  if (step === 'registered' && !registrationCode) {
    registrationCode = allocateProjectCode();
    for (const label of document.querySelectorAll('#registration [data-registration-code]')) label.textContent = registrationCode;
    savedPreviewProjects.set(registrationCode, {title, description, tools: []});
  }
  const beforeRegistration = ['results', 'reuse', 'review', 'edit'].includes(step);
  if (step === 'registered') resetChoices(licenseActions);
  const offerLicenses = step === 'registered' && !registrationForRelease;
  const panel = panels.find(({ dataset }) => dataset.panel === step);
  const alreadyVisible = panel && !panel.hidden;
  const returningToProjects = step === 'results' && !firstMessage && alreadyVisible;

  for (const panel of panels) {
    const name = panel.dataset.panel;
    const showReceipt = name === 'registered' && !beforeRegistration;
    const showOffer = name === 'license-offer' && offerLicenses;
    const showPrompt = !typedIdea && (name === 'describe' || name === 'clarify');
    const showMatches = name === 'results' && hasMatches;
    const hide = name !== step && !showReceipt && !showOffer && !showPrompt && !showMatches;
    if (!firstMessage && !panel.hidden && (hide || (returningToProjects && name === 'results'))) {
      const entry = archiveChatMessage(panel, panel.parentElement, panel);
      entry.setAttribute('data-registration-history', '');
    }
    panel.hidden = hide;
  }

  if (panel && ['review', 'edit', 'tool'].includes(step)) resetChoices(panel.querySelector('.shortcuts'));
  if (step === 'tool') {
    const available = licenseForm.querySelector('[name=tool]:enabled');
    licenseForm.querySelector('[type=submit]').hidden = !available;
    document.querySelector('#tool-hint').textContent = available
      ? 'Selecione apenas as ferramentas que você vai usar neste projeto.'
      : 'Você já tem uma licença ou um pedido para cada ferramenta desta lista.';
  }
  if (step === 'results') {
    resetChoices(resultActions);
    resultActions.hidden = Boolean(typedIdea);
  }
  if (returningToProjects && !typedIdea) {
    document.querySelector('#similar-projects-intro').textContent = 'Trouxe de volta os projetos parecidos para você consultar.';
  }
  licenseActions.hidden = !offerLicenses;
  document.querySelector('#review-title').textContent = title;
  document.querySelector('#review-description').textContent = description;
  for (const label of document.querySelectorAll('#registration [data-registration-title]')) label.textContent = title;
  document.querySelector('#requested-tools').textContent = tools;

  if (step === 'registered' && registrationForRelease) {
    panel.parentElement.append(panel);
    document.dispatchEvent(new CustomEvent('aura:registration-finished', {detail: registrationCode}));
    return;
  }
  if (['reuse', 'no-request', 'requested'].includes(step)) {
    panel.parentElement.append(panel);
    document.dispatchEvent(new CustomEvent('aura:registration-finished'));
    return;
  }
  const nextFocus = panel ? panel.querySelector('[tabindex="-1"]') : resultActions.querySelector('button');
  if (panel) {
    if (firstMessage) {
      revealChatMessage(firstMessage, firstMessage.querySelector('[tabindex="-1"]'), {instant: true, alignTop: true});
    } else {
      if (!alreadyVisible || returningToProjects) panel.parentElement.append(panel);
      if (offerLicenses) panel.parentElement.append(document.querySelector('[data-panel="license-offer"]'));
      const nextMessage = alreadyVisible && offerLicenses
        ? document.querySelector('[data-panel="license-offer"]')
        : panel;
      revealChatMessage(nextMessage, nextMessage === panel ? nextFocus : nextMessage.querySelector('button:not([hidden])'), {alignTop: step === 'registered'});
    }
    if (offerLicenses && !alreadyVisible) {
      animateChatMessage(document.querySelector('[data-panel="license-offer"]'), 90);
    }
  } else {
    nextFocus.focus({preventScroll: true});
  }
}

function resetChoices(group) {
  group.hidden = false;
  for (const option of group.querySelectorAll('button')) option.disabled = false;
}

function commitChoice(button) {
  const group = button.closest('.shortcuts');
  const reply = button.closest('.reply');
  const title = button.querySelector('strong') || button;
  const message = appendUserRequest(title.textContent.trim(), reply.parentElement, reply.nextSibling);
  if (reply.closest('#registration')) message.setAttribute('data-registration-history', '');
  group.hidden = true;
}

function lockMenuOptions() {
  for (const group of document.querySelectorAll('[data-menu-options]')) {
    group.hidden = true;
    for (const button of group.querySelectorAll('button')) button.disabled = true;
  }
}

function runMenuAction(action) {
  lockMenuOptions();
  document.dispatchEvent(new CustomEvent('aura:open-flow', {detail: action}));
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-menu-action]:enabled');
  if (!button) return;
  commitChoice(button);
  runMenuAction(button.dataset.menuAction);
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-step]:enabled');
  if (!button) return;

  commitChoice(button);

  if (button.dataset.step === 'edit') {
    titleField.value = title;
    descriptionField.value = description;
  }

  if (button.dataset.step === 'requested') savedPreviewProjects.get(registrationCode).tools = [button.dataset.tools];
  showStep(button.dataset.step, button.dataset.tools);
});

projectForm.addEventListener('submit', (event) => {
  event.preventDefault();

  for (const field of [titleField, descriptionField]) {
    field.value = field.value.trim();
  }
  if (!projectForm.reportValidity()) return;

  commitChoice(projectForm.querySelector('[type=submit]'));
  title = titleField.value;
  description = descriptionField.value;
  showStep('review');
});

licenseForm.addEventListener('change', () => {
  toolFeedback.textContent = '';
});

licenseForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const selected = new FormData(licenseForm).getAll('tool');
  if (!selected.length) {
    toolFeedback.textContent = 'Para eu abrir o pedido, selecione pelo menos uma ferramenta.';
    licenseForm.querySelector('[name=tool]:enabled')?.focus();
    return;
  }

  commitChoice(licenseForm.querySelector('[type=submit]'));
  savedPreviewProjects.get(registrationCode).tools = selected;
  showStep('requested', new Intl.ListFormat('pt-BR').format(selected));
});

const infoButton = document.querySelector('#open-info');
const infoTopics = document.querySelector('#info-topics');
const messageForm = document.querySelector('#chat-message-form');
const messageInput = document.querySelector('#chat-message');
const messageFeedback = document.querySelector('#chat-feedback');
const infoAnswer = document.querySelector('#info-answer');

function archiveChatMessage(message, destination, before) {
  const copy = message.cloneNode(true);
  copy.removeAttribute('data-panel');
  copy.querySelector('.scenario-preview')?.remove();
  for (const form of copy.querySelectorAll('form')) {
    if (form.hidden) {
      form.remove();
      continue;
    }
    const prompt = document.createElement('p');
    prompt.className = 'bubble';
    prompt.textContent = form.querySelector('fieldset:not([hidden]) > legend')?.textContent || form.getAttribute('aria-label');
    form.replaceWith(prompt);
  }
  for (const button of copy.querySelectorAll('button:not(#eval-alternate)')) button.remove();
  copy.removeAttribute('id');
  copy.removeAttribute('tabindex');
  for (const element of copy.querySelectorAll('[id], [tabindex]')) {
    element.removeAttribute('id');
    element.removeAttribute('tabindex');
  }
  for (const label of copy.querySelectorAll('label[for]')) label.removeAttribute('for');
  for (const control of copy.querySelectorAll('button, input, select, textarea, fieldset')) {
    control.disabled = true;
  }
  destination.insertBefore(copy, before);
  return copy;
}

function showWelcomeOptions({instant = false, confirmation, promptText = 'O que você gostaria de fazer agora?'} = {}) {
  const welcome = document.querySelector('#welcome');
  const original = document.querySelector('#welcome-message').closest('.reply');
  const message = original.cloneNode(true);
  message.hidden = false;
  const prompt = message.querySelector('.bubble');
  prompt.removeAttribute('id');
  prompt.tabIndex = -1;
  prompt.textContent = promptText;
  const options = message.querySelector('[data-menu-options]');
  resetChoices(options);
  for (const button of options.querySelectorAll('button')) {
    button.removeAttribute('id');
    button.removeAttribute('aria-expanded');
    button.removeAttribute('aria-controls');
  }
  welcome.append(message);
  if (confirmation) {
    const receipt = confirmation.matches('.bubble') ? confirmation : confirmation.querySelector('.bubble') || confirmation;
    receipt.tabIndex = -1;
    revealChatMessage(confirmation, receipt, {instant, alignTop: true});
    animateChatMessage(message, 90);
  } else {
    revealChatMessage(message, prompt, {instant});
  }
}

function archiveInfo() {
  const welcome = document.querySelector('#welcome');
  if (!infoTopics.hidden) {
    archiveChatMessage(infoTopics, welcome, infoTopics);
    if (!infoAnswer.hidden) archiveChatMessage(infoAnswer, welcome, infoAnswer);
  }
  infoTopics.hidden = true;
  infoAnswer.hidden = true;
  syncMessageComposer();
  infoButton.setAttribute('aria-expanded', 'false');
}

function openInfoTopics() {
  if (!infoTopics.hidden) {
    revealChatMessage(infoTopics, infoTopics.querySelector('p'), {animate: false});
    return;
  }

  resetChoices(infoTopics.querySelector('[data-choice-group]'));
  document.querySelector('#welcome').append(infoTopics, infoAnswer);
  infoTopics.hidden = false;
  syncMessageComposer();
  infoButton.setAttribute('aria-expanded', 'true');
  revealChatMessage(infoTopics, infoTopics.querySelector('p'));
}

document.querySelector('#ask-again').addEventListener('click', event => {
  commitChoice(event.currentTarget);
  messageInput.focus({preventScroll: true});
});

const infoTopicButtons = [...infoTopics.querySelectorAll('[data-info-topic]')];

function showInfoAnswer(question, topic, fromCard = false) {
  const bubble = infoAnswer.querySelector('.bubble');
  if (!infoAnswer.hidden) {
    archiveChatMessage(infoAnswer, infoAnswer.parentElement, infoAnswer);
  }
  infoAnswer.parentElement.append(infoAnswer);
  infoAnswer.querySelector('.shortcuts').hidden = false;
  const echo = document.querySelector('#info-question-echo');
  echo.hidden = fromCard;
  echo.textContent = fromCard ? '' : question;
  document.querySelector('#info-answer-text').textContent = fromCard
    ? '[Conteúdo sobre o assunto]'
    : topic?.answer || 'Ainda não tenho uma resposta para essa pergunta. Posso ajudar com um dos temas acima. Você também pode escrever a pergunta de outro jeito.';
  const learnMore = document.querySelector('#info-learn-more');
  learnMore.hidden = fromCard || !topic;
  document.querySelector('#topic-action').hidden = !fromCard;
  document.querySelector('#ask-again').hidden = fromCard;
  if (topic) {
    learnMore.href = topic.link;
    learnMore.textContent = 'Saiba mais — ' + topic.linkLabel;
  }
  document.querySelector('#ask-about-topic').hidden = fromCard || !topic;
  infoAnswer.hidden = false;
  revealChatMessage(infoAnswer, bubble);
}

for (const button of infoTopicButtons) {
  button.addEventListener('click', () => {
    if (button.disabled) return;
    commitChoice(button);
    showInfoAnswer(button.querySelector('strong').textContent, button.dataset, true);
  });
}

const infoTopicsByKeyword = [
  [/\b(cursos?|treinamentos?|academia|aprender|capacitacao)\b/, 'academia'],
  [/\b(deep|wide|metodologias?)\b/, 'metodologias'],
  [/\b(ferramentas?|licencas?|marketplace|copilot)\b/, 'marketplace'],
  [/\b(politicas?|normas?|regras?|governanca|avaliacao|liberacao)\b/, 'politicas'],
  [/\b(portfolio|projetos?|agentes?)\b/, 'portfolio'],
];

function normalizeRequest(request) {
  return request.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function findInfoTopic(normalized) {
  const topic = infoTopicsByKeyword.find(([keywords]) => keywords.test(normalized));
  return infoTopicButtons.find(option => option.dataset.infoTopic === topic?.[1]);
}

function syncMessageComposer() {
  const prompt = infoTopics.hidden ? 'Digite o que você quer fazer' : 'Escreva sua pergunta sobre IA';
  messageInput.placeholder = prompt;
  messageInput.setAttribute('aria-label', prompt);
  messageFeedback.textContent = '';
}

function appendUserRequest(request, destination = document.querySelector('#welcome'), before = null) {
  const message = document.createElement('article');
  message.className = 'outgoing';
  message.setAttribute('aria-label', 'Você');
  const text = document.createElement('p');
  text.textContent = request;
  message.append(text);
  destination.insertBefore(message, before);
  return message;
}

function guideFreeText(request, promptText) {
  lockMenuOptions();
  document.dispatchEvent(new CustomEvent('aura:open-flow', {detail: {flow: 'welcome', request, promptText}}));
}

function wantsMainMenu(text) {
  const phrase = text.replace(/[!?.,]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (/\bnao quero (?:mais )?(?:continuar|seguir)\b/.test(phrase)) return true;
  if (/\b(nao quero|nao gostaria|sem voltar)\b/.test(phrase)) return false;
  const destination = /\b(menu(?: principal| inicial)?|opcoes (?:iniciais|do inicio|do menu)|tela inicial|inicio|comeco)\b/;
  const navigation = /\b(voltar|volta|volte|ir|retornar|retorne|ver|mostrar|mostre|abrir|abra|levar|leva|acessar|rever)\b/;
  return /^(?:menu(?: principal| inicial)?|opcoes iniciais|inicio|tela inicial|voltar|recomecar|comecar de novo|fazer outra coisa)$/.test(phrase)
    || (navigation.test(phrase) && destination.test(phrase))
    || /^(?:quero |gostaria de |prefiro )?(?:recomecar|comecar (?:de novo|do zero)|sair (?:daqui|deste fluxo|do cadastro|da avaliacao)|abandonar (?:o cadastro|a avaliacao|o fluxo)|fazer outra coisa)$/.test(phrase);
}

messageForm.addEventListener('submit', event => {
  event.preventDefault();

  const request = messageInput.value.trim();
  if (!request) {
    messageInput.value = '';
    messageForm.reportValidity();
    return;
  }

  const normalized = normalizeRequest(request);
  const topic = findInfoTopic(normalized);
  messageInput.value = '';
  messageFeedback.textContent = '';
  if (wantsMainMenu(normalized)) {
    guideFreeText(request);
    return;
  }
  const projectGoal = /\b(?:quero|queria|preciso|gostaria|pensei|pretendo|busco|procur[oa])\b.{0,65}\b(?:uma? (?:ferramenta|solucao|sistema|assistente|agente|aplicativo|bot|projeto) (?:que|para|pra)|automatizar|mapear|desenvolver|construir|organizar|criar (?:uma?|algo para)|usar ia para)\b/.test(normalized)
    || /\b(?:minha ideia (?:e|seria)|meu projeto (?:e|consiste)|uma? (?:ferramenta|solucao|sistema) que)\b/.test(normalized);
  // A pessoa também pode descrever a ideia como um nome de projeto.
  const projectName = /^(?:(?:quero|preciso de|gostaria de)\s+)?(?:(?:um|uma)\s+)?(?:agendador[a]?|agendamento|gerador[a]?|classificador[a]?|organizador[a]?|monitoramento|automacao|assistente|bot|agente|sistema|ferramenta)\s+(?:de|do|da|dos|das|para|pra|que)\s+\S/.test(normalized)
    && !/[?]/.test(request);
  if (projectGoal || projectName) {
    lockMenuOptions();
    document.dispatchEvent(new CustomEvent('aura:open-flow', {detail: {flow: 'registration', idea: request}}));
    return;
  }
  const unrelated = /\b(ferias|holerite|previsao do tempo|receita de bolo)\b/.test(normalized);
  const aiContext = topic || /\b(ia|inteligencia artificial|automatizar|automacao)\b/.test(normalized);
  if (unrelated && !aiContext) {
    const limit = /\bferias\b/.test(normalized)
      ? 'Não consigo consultar informações de férias por aqui.'
      : 'Essa pergunta fica fora dos assuntos que consigo consultar por aqui.';
    guideFreeText(request, limit + ' Posso ajudar com um projeto ou uma dúvida sobre IA na RD Saúde. O que você gostaria de fazer?');
    return;
  }
  if (!topic && !aiContext && /^(?:qual|quem|quando|quanto|quantos|onde|como)\b/.test(normalized) && !/\b(cadastr|liber|aprov|avali|ideia)/.test(normalized)) {
    guideFreeText(request, 'Não identifiquei uma relação com projetos ou uso de IA na RD Saúde. Se sua pergunta for sobre um desses assuntos, me conte um pouco mais.');
    return;
  }
  if (!infoTopics.hidden) {
    showInfoAnswer(request, topic?.dataset);
    return;
  }

  const wantsToResume = /^(quero )?(iniciar pedido de liberacao|solicitar liberacao para uso|escolher um projeto para avaliacao|solicitar liberacao deste projeto|escolher projeto para liberacao|continuar de onde paramos|retomar o projeto)\b/.test(normalized);
  const wantsOtherOptions = /^(quero )?(fazer outra coisa|ver opcoes do menu principal)\b/.test(normalized);
  if (wantsToResume || wantsOtherOptions) {
    const action = wantsToResume ? 'resume' : 'welcome';
    const returningButton = document.querySelector(
      '#returning-welcome:not([hidden]) button[data-menu-action="' + action + '"]:enabled'
    );
    if (returningButton) {
      returningButton.click();
      return;
    }
  }

  const release = /\b(projeto pronto|pronto para uso|liberar|liberacao|avaliar|avaliacao|aprovar|aprovacao)\b/;
  const registration = /\b(cadastrar|cadastro|registrar|inscrever|criar|ideia|novo projeto|pedir licencas?|solicitar licencas?)\b/;
  const question = /[?]|\b(como|onde|quais?|qual|por que|o que|sobre)\b/;

  if (topic && question.test(normalized)) {
    runMenuAction('info');
    showInfoAnswer(request, topic.dataset);
  } else if (release.test(normalized)) {
    runMenuAction('evaluation');
  } else if (registration.test(normalized)) {
    runMenuAction('registration');
  } else if (topic || /\b(consultar|informacoes|duvidas?)\b/.test(normalized)) {
    runMenuAction('info');
    if (topic) showInfoAnswer(request, topic.dataset);
  } else {
    guideFreeText(request, 'Me conte um pouco mais. Você tem uma ideia de projeto, quer liberar um projeto pronto ou tem uma dúvida sobre IA?');
  }
});

const sidebar = document.querySelector('#app-sidebar');
const sidebarToggle = document.querySelector('#sidebar-toggle');

function setSidebarExpanded(expanded) {
  sidebar.classList.toggle('is-expanded', expanded);
  sidebarToggle.setAttribute('aria-expanded', String(expanded));
  sidebarToggle.setAttribute('aria-label', expanded ? 'Recolher menu' : 'Expandir menu');
}

sidebarToggle.addEventListener('click', () => {
  setSidebarExpanded(!sidebar.classList.contains('is-expanded'));
});

sidebar.addEventListener('click', event => {
  const item = event.target.closest('.app-nav-item');
  if (!item) return;
  setSidebarExpanded(false);
  if (!item.dataset.sidebarTopic) return;

  runMenuAction('info');
  infoTopicButtons.find(button => button.dataset.infoTopic === item.dataset.sidebarTopic).click();
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (sidebar.classList.contains('is-expanded')) {
    setSidebarExpanded(false);
    sidebarToggle.focus({preventScroll: true});
  }
});
