(() => {
  const STORAGE_KEY = "on-records-v1";
  const form = document.querySelector("#entry-form");
  const nameInput = document.querySelector("#entry-name");
  const textInput = document.querySelector("#entry-text");
  const characterCount = document.querySelector("#character-count");
  const todayDate = document.querySelector("#today-date");
  const entryCount = document.querySelector("#entry-count");
  const entryList = document.querySelector("#entry-list");
  const saveButton = document.querySelector("#save-entry");
  const saveButtonLabel = document.querySelector("#save-entry-label");
  const resetButton = document.querySelector("#reset-entry");
  const feedback = document.querySelector("#save-feedback");

  let entries = [];
  let storageReady = true;
  let activeEntryId = null;

  function getDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getDateFromKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  function formatDate(date, options) {
    const value = new Intl.DateTimeFormat("pt-BR", options).format(date);
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function isEntry(entry) {
    return entry && typeof entry.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
      !Number.isNaN(getDateFromKey(entry.date).getTime()) &&
      typeof entry.text === "string" &&
      (entry.name === undefined || typeof entry.name === "string");
  }

  function normalizeEntry(entry) {
    return {
      id: typeof entry.id === "string" ? entry.id : `legacy-${entry.date}`,
      date: entry.date,
      name: entry.name || "Registro",
      text: entry.text,
      updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt : `${entry.date}T12:00:00.000Z`
    };
  }

  function showFeedback(message, state) {
    feedback.textContent = message;
    feedback.dataset.state = state;
  }

  function loadEntries() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];

      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(isEntry)) {
        throw new Error("Os registros salvos têm um formato inválido.");
      }
      return parsed.map(normalizeEntry);
    } catch (error) {
      storageReady = false;
      saveButton.disabled = true;
      showFeedback("Não foi possível carregar seus registros neste navegador.", "error");
      console.error("Falha ao carregar os registros do On:", error);
      return [];
    }
  }

  function renderEntries() {
    const sortedEntries = [...entries].sort((first, second) => second.updatedAt.localeCompare(first.updatedAt));
    entryCount.textContent = `${entries.length} ${entries.length === 1 ? "registro" : "registros"}`;
    entryList.replaceChildren();

    if (sortedEntries.length === 0) {
      const emptyState = document.createElement("p");
      emptyState.className = "empty-entries";
      emptyState.textContent = "Seus registros vão aparecer aqui.";
      entryList.append(emptyState);
      return;
    }

    sortedEntries.forEach((entry) => {
      const card = document.createElement("article");
      card.className = "entry-card";

      const top = document.createElement("div");
      top.className = "entry-card-top";

      const date = document.createElement("time");
      date.dateTime = entry.date;
      date.textContent = formatDate(getDateFromKey(entry.date), {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });

      const actions = document.createElement("div");
      actions.className = "entry-card-actions";
      [
        ["edit", "Reescrever"],
        ["delete", "Excluir"]
      ].forEach(([action, label]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `entry-action entry-action-${action}`;
        button.dataset.action = action;
        button.dataset.entryId = entry.id;
        button.textContent = label;
        button.setAttribute("aria-label", `${label}: ${entry.name}`);
        actions.append(button);
      });

      top.append(date, actions);

      const name = document.createElement("h3");
      name.className = "entry-card-title";
      name.textContent = entry.name || "Registro";

      const text = document.createElement("p");
      text.textContent = entry.text;
      card.append(top, name, text);
      entryList.append(card);
    });
  }

  function showEntryDate(dateKey) {
    todayDate.dateTime = dateKey;
    todayDate.textContent = formatDate(getDateFromKey(dateKey), {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function updateCharacterCount() {
    characterCount.textContent = `${textInput.value.length} / 3000`;
  }

  function resetForm() {
    activeEntryId = null;
    form.reset();
    showEntryDate(getDateKey(new Date()));
    saveButtonLabel.textContent = "Salvar registro";
    resetButton.hidden = true;
    updateCharacterCount();
  }

  function hasUnsavedChanges() {
    if (activeEntryId === null) {
      return Boolean(nameInput.value.trim() || textInput.value.trim());
    }
    const activeEntry = entries.find((entry) => entry.id === activeEntryId);
    return activeEntry && (
      nameInput.value !== activeEntry.name ||
      textInput.value !== activeEntry.text
    );
  }

  function openEntry(entry) {
    if (hasUnsavedChanges() && !window.confirm("Descartar as alterações não salvas?")) return;
    activeEntryId = entry.id;
    nameInput.value = entry.name;
    textInput.value = entry.text;
    showEntryDate(entry.date);
    saveButtonLabel.textContent = "Atualizar registro";
    resetButton.hidden = false;
    updateCharacterCount();
    showFeedback(`Reescrevendo: ${entry.name}`, "success");
    nameInput.focus();
  }

  function persistEntries(nextEntries) {
    if (!storageReady) {
      showFeedback("Os registros estão indisponíveis para salvar agora.", "error");
      return false;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
      return true;
    } catch (error) {
      showFeedback("Não foi possível salvar. Verifique o espaço disponível no navegador.", "error");
      console.error("Falha ao salvar os registros do On:", error);
      return false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!storageReady) {
      showFeedback("O registro está indisponível para salvar agora.", "error");
      return;
    }

    const name = nameInput.value.trim();
    const text = textInput.value.trim();
    if (!name) {
      showFeedback("Digite o nome do registro.", "error");
      nameInput.focus();
      return;
    }
    if (!text) {
      showFeedback("Digite o conteúdo do registro.", "error");
      textInput.focus();
      return;
    }

    const existingEntry = entries.find((entry) => entry.id === activeEntryId);
    const entry = {
      id: existingEntry ? existingEntry.id : createId(),
      date: existingEntry ? existingEntry.date : getDateKey(new Date()),
      name,
      text,
      updatedAt: new Date().toISOString()
    };
    const nextEntries = existingEntry
      ? entries.map((item) => item.id === existingEntry.id ? entry : item)
      : [...entries, entry];

    if (!persistEntries(nextEntries)) {
      return;
    }

    entries = nextEntries;
    renderEntries();
    resetForm();
    showFeedback(existingEntry ? "Registro atualizado." : "Registro salvo.", "success");
  });

  entryList.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const entry = entries.find((item) => item.id === button.dataset.entryId);
    if (!entry) {
      showFeedback("Este registro não está mais disponível.", "error");
      return;
    }

    if (button.dataset.action === "edit") {
      openEntry(entry);
      return;
    }

    if (button.dataset.action === "delete" && window.confirm(`Excluir o registro “${entry.name}”?`)) {
      const nextEntries = entries.filter((item) => item.id !== entry.id);
      if (!persistEntries(nextEntries)) return;
      entries = nextEntries;
      if (activeEntryId === entry.id) resetForm();
      renderEntries();
      showFeedback("Registro excluído.", "success");
    }
  });

  resetButton.addEventListener("click", () => {
    if (hasUnsavedChanges() && !window.confirm("Descartar as alterações não salvas?")) return;
    resetForm();
    showFeedback("Novo registro.", "success");
    nameInput.focus();
  });

  textInput.addEventListener("input", updateCharacterCount);

  entries = loadEntries();
  showEntryDate(getDateKey(new Date()));
  updateCharacterCount();
  renderEntries();

  function createId() {
    return window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
})();
