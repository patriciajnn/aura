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

(() => {
  const form = document.querySelector('#chat-message-form');
  const input = document.querySelector('#chat-message');
  const history = document.querySelector('#welcome');
  const compact = document.body.classList.contains('report-chat-compact');
  const reportConversation = compact || new URLSearchParams(location.search).get('conversa') === 'relatorio';
  const storageKey = 'aura.report-chat';
  const responseText = '[Seguir as orientacoes do documento para o caso em que o cliente digita algo]';

  function readConversation() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey));
      return {
        messages: Array.isArray(saved?.messages) ? saved.messages.filter(message => typeof message === 'string') : [],
        draft: typeof saved?.draft === 'string' ? saved.draft : ''
      };
    } catch {
      return {messages: [], draft: ''};
    }
  }

  let conversation = reportConversation ? readConversation() : {messages: [], draft: ''};

  function saveConversation() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(conversation));
    } catch {
      // Messages stay visible in the current chat if storage is unavailable.
    }
  }

  function appendReply(request) {
    appendUserRequest(request, history);

    const reply = document.createElement('article');
    reply.className = 'reply';
    reply.setAttribute('aria-label', 'Aura');

    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = '✧';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.tabIndex = -1;
    bubble.textContent = responseText;
    reply.append(avatar, bubble);
    history.append(reply);
    return {reply, bubble};
  }

  if (reportConversation) {
    input.value = conversation.draft;
    for (const request of conversation.messages) appendReply(request);
    history.scrollTop = history.scrollHeight;
    input.addEventListener('input', () => {
      conversation.draft = input.value;
      saveConversation();
    });
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      const saved = readConversation();
      if (saved.messages.length < conversation.messages.length) return;
      for (const request of saved.messages.slice(conversation.messages.length)) appendReply(request);
      if (saved.messages.length > conversation.messages.length) history.scrollTop = history.scrollHeight;
      conversation = saved;
      input.value = saved.draft;
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const request = input.value.trim();
    input.value = '';
    if (!request) {
      form.reportValidity();
      return;
    }

    if (reportConversation) {
      conversation.messages.push(request);
      conversation.draft = '';
      saveConversation();
    }

    const {reply, bubble} = appendReply(request);
    if (compact) {
      bubble.focus({preventScroll: true});
      history.scrollTop = history.scrollHeight;
    } else {
      revealChatMessage(reply, bubble);
    }
  });
})();
