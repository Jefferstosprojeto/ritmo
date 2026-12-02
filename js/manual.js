// Aplica o tema escolhido no app também ao manual.
try {
  const t = JSON.parse(localStorage.getItem('ritmo.settings'))?.theme;
  if (t === 'setubal') document.documentElement.dataset.theme = t;
} catch { /* sem ajustes salvos */ }
