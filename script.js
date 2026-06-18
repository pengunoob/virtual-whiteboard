const STORAGE_KEY = "canvashub-workspace-v1";

const defaultState = {
  people: [
    { id: "person-1", name: "Avery Chen", role: "Operations" },
    { id: "person-2", name: "Maya Patel", role: "Design" },
    { id: "person-3", name: "Noah Rivera", role: "Finance" }
  ],
  materials: [
    {
      id: "material-1",
      type: "Note",
      title: "Launch brainstorm",
      details: "Collect open questions, customer quotes, and the first draft of project priorities.",
      fileName: "",
      fileType: "",
      fileSize: 0,
      preview: "",
      createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString()
    },
    {
      id: "material-2",
      type: "Spreadsheet",
      title: "Budget tracker",
      details: "Shared cost assumptions and rough estimates for next quarter.",
      fileName: "q3-budget.xlsx",
      fileType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      fileSize: 382000,
      preview: "",
      createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString()
    }
  ],
  goals: [
    {
      id: "goal-1",
      title: "Choose the presentation outline",
      ownerId: "person-2",
      done: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString()
    },
    {
      id: "goal-2",
      title: "Confirm spreadsheet assumptions",
      ownerId: "person-3",
      done: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString()
    }
  ],
  shares: [
    {
      id: "share-1",
      materialId: "material-2",
      materialTitle: "Budget tracker",
      peopleIds: ["person-1", "person-3"],
      message: "Please check the line items before Friday planning.",
      createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString()
    }
  ]
};

const elements = {
  materialForm: document.querySelector("#materialForm"),
  materialType: document.querySelector("#materialType"),
  materialTitle: document.querySelector("#materialTitle"),
  materialDetails: document.querySelector("#materialDetails"),
  materialFile: document.querySelector("#materialFile"),
  materialList: document.querySelector("#materialList"),
  libraryFilter: document.querySelector("#libraryFilter"),
  goalForm: document.querySelector("#goalForm"),
  goalTitle: document.querySelector("#goalTitle"),
  goalOwner: document.querySelector("#goalOwner"),
  goalBoard: document.querySelector("#goalBoard"),
  clearDoneGoals: document.querySelector("#clearDoneGoals"),
  shareForm: document.querySelector("#shareForm"),
  shareMaterial: document.querySelector("#shareMaterial"),
  shareMessage: document.querySelector("#shareMessage"),
  peopleGrid: document.querySelector("#peopleGrid"),
  shareFeed: document.querySelector("#shareFeed"),
  addPersonButton: document.querySelector("#addPersonButton"),
  personDialog: document.querySelector("#personDialog"),
  personForm: document.querySelector("#personForm"),
  personName: document.querySelector("#personName"),
  personRole: document.querySelector("#personRole"),
  cancelPersonButton: document.querySelector("#cancelPersonButton"),
  resetDemoButton: document.querySelector("#resetDemoButton"),
  materialCount: document.querySelector("#materialCount"),
  goalCount: document.querySelector("#goalCount"),
  sharedCount: document.querySelector("#sharedCount"),
  emptyStateTemplate: document.querySelector("#emptyStateTemplate"),
  tabButtons: [...document.querySelectorAll("[data-tab-target]")],
  tabPanels: [...document.querySelectorAll("[role='tabpanel']")]
};

let state = loadState();

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return structuredClone(defaultState);
  }

  try {
    const parsed = JSON.parse(saved);
    return {
      people: Array.isArray(parsed.people) ? parsed.people : [],
      materials: Array.isArray(parsed.materials) ? parsed.materials : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      shares: Array.isArray(parsed.shares) ? parsed.shares : []
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId(prefix) {
  if (window.crypto && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getPerson(id) {
  return state.people.find((person) => person.id === id);
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function formatFileSize(bytes) {
  if (!bytes) {
    return "";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function makeElement(tag, className, text) {
  const node = document.createElement(tag);

  if (className) {
    node.className = className;
  }

  if (text !== undefined) {
    node.textContent = text;
  }

  return node;
}

function makeEmptyState(message) {
  const node = elements.emptyStateTemplate.content.firstElementChild.cloneNode(true);
  node.querySelector("p").textContent = message;
  return node;
}

function clearNode(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function switchWorkspaceTab(targetId, focusTab = false) {
  elements.tabButtons.forEach((button) => {
    const isActive = button.dataset.tabTarget === targetId;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
    button.tabIndex = isActive ? 0 : -1;

    if (isActive && focusTab) {
      button.focus();
    }
  });

  elements.tabPanels.forEach((panel) => {
    const isActive = panel.id === targetId;
    panel.classList.toggle("active", isActive);
    panel.hidden = !isActive;
  });
}

function readImagePreview(file) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith("image/") || file.size > 950000) {
      resolve("");
      return;
    }

    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => resolve(""));
    reader.readAsDataURL(file);
  });
}

function renderMetrics() {
  elements.materialCount.textContent = state.materials.length;
  elements.goalCount.textContent = state.goals.filter((goal) => !goal.done).length;
  elements.sharedCount.textContent = state.shares.length;
}

function renderPeopleControls() {
  clearNode(elements.goalOwner);
  clearNode(elements.peopleGrid);

  state.people.forEach((person) => {
    const ownerOption = document.createElement("option");
    ownerOption.value = person.id;
    ownerOption.textContent = person.name;
    elements.goalOwner.appendChild(ownerOption);

    const label = makeElement("label", "person-option");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = person.id;
    checkbox.name = "people";

    const text = makeElement("span", "person-text");
    text.appendChild(makeElement("strong", "", person.name));
    text.appendChild(makeElement("span", "", person.role));

    label.append(checkbox, text);
    elements.peopleGrid.appendChild(label);
  });
}

function renderMaterialSelect() {
  clearNode(elements.shareMaterial);

  if (state.materials.length === 0) {
    const option = document.createElement("option");
    option.textContent = "Add a material first";
    option.value = "";
    elements.shareMaterial.appendChild(option);
    elements.shareMaterial.disabled = true;
    return;
  }

  elements.shareMaterial.disabled = false;
  state.materials.forEach((material) => {
    const option = document.createElement("option");
    option.value = material.id;
    option.textContent = `${material.title} (${material.type})`;
    elements.shareMaterial.appendChild(option);
  });
}

function renderMaterials() {
  clearNode(elements.materialList);

  const filter = elements.libraryFilter.value;
  const materials = filter === "all"
    ? state.materials
    : state.materials.filter((material) => material.type === filter);

  if (materials.length === 0) {
    const message = state.materials.length === 0
      ? "Add emails, notes, screenshots, presentations, or spreadsheets to start the shared canvas."
      : "No materials match this filter yet.";
    elements.materialList.appendChild(makeEmptyState(message));
    return;
  }

  materials.forEach((material) => {
    const card = makeElement("article", "material-card");
    card.dataset.type = material.type;

    const topline = makeElement("div", "card-topline");
    const titleWrap = makeElement("div", "card-title");
    titleWrap.appendChild(makeElement("h3", "", material.title));
    titleWrap.appendChild(makeElement("p", "", `Added ${formatDate(material.createdAt)}`));

    const tagRow = makeElement("div", "tag-row");
    tagRow.appendChild(makeElement("span", "tag", material.type));

    topline.append(titleWrap, tagRow);
    card.appendChild(topline);

    if (material.details) {
      card.appendChild(makeElement("p", "card-detail", material.details));
    }

    if (material.preview || material.fileName) {
      const attachment = makeElement("div", "attachment-preview");

      if (material.preview) {
        const image = document.createElement("img");
        image.src = material.preview;
        image.alt = `${material.title} attachment preview`;
        attachment.appendChild(image);
      }

      if (material.fileName) {
        attachment.appendChild(
          makeElement("span", "file-meta", `${material.fileName} ${formatFileSize(material.fileSize)}`)
        );
      }

      card.appendChild(attachment);
    }

    const actions = makeElement("div", "card-actions");
    const quickShare = makeElement("button", "ghost-button", "Share");
    quickShare.type = "button";
    quickShare.addEventListener("click", () => {
      switchWorkspaceTab("sharing");
      elements.shareMaterial.value = material.id;
      document.querySelector("#sharing").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    const remove = makeElement("button", "icon-button", "Delete");
    remove.type = "button";
    remove.addEventListener("click", () => deleteMaterial(material.id));

    actions.append(quickShare, remove);
    card.appendChild(actions);
    elements.materialList.appendChild(card);
  });
}

function renderGoals() {
  clearNode(elements.goalBoard);

  if (state.goals.length === 0) {
    elements.goalBoard.appendChild(makeEmptyState("Add the next goal or idea your team should act on."));
    return;
  }

  const sortedGoals = [...state.goals].sort((a, b) => Number(a.done) - Number(b.done));

  sortedGoals.forEach((goal) => {
    const owner = getPerson(goal.ownerId);
    const card = makeElement("article", goal.done ? "goal-card done" : "goal-card");

    const checkbox = document.createElement("input");
    checkbox.className = "goal-toggle";
    checkbox.type = "checkbox";
    checkbox.checked = goal.done;
    checkbox.setAttribute("aria-label", `Mark ${goal.title} complete`);
    checkbox.addEventListener("change", () => {
      goal.done = checkbox.checked;
      saveState();
      renderAll();
    });

    const content = makeElement("div", "");
    content.appendChild(makeElement("h3", "", goal.title));

    const meta = makeElement("div", "goal-meta");
    meta.appendChild(makeElement("span", goal.done ? "status-pill done" : "status-pill", goal.done ? "Done" : "Open"));
    meta.appendChild(makeElement("span", "person-chip", owner ? owner.name : "Unassigned"));
    content.appendChild(meta);

    const actions = makeElement("div", "goal-actions");
    const remove = makeElement("button", "icon-button", "Delete");
    remove.type = "button";
    remove.addEventListener("click", () => deleteGoal(goal.id));
    actions.appendChild(remove);
    content.appendChild(actions);

    card.append(checkbox, content);
    elements.goalBoard.appendChild(card);
  });
}

function renderShares() {
  clearNode(elements.shareFeed);

  if (state.shares.length === 0) {
    elements.shareFeed.appendChild(makeEmptyState("Shared packets will appear here with the people and context attached."));
    return;
  }

  state.shares.forEach((share) => {
    const card = makeElement("article", "share-card");
    const top = makeElement("div", "card-topline");
    const titleWrap = makeElement("div", "card-title");
    titleWrap.appendChild(makeElement("h3", "", share.materialTitle));
    titleWrap.appendChild(makeElement("p", "", "Share packet"));

    const time = document.createElement("time");
    time.dateTime = share.createdAt;
    time.textContent = formatDate(share.createdAt);

    top.append(titleWrap, time);
    card.appendChild(top);

    const people = makeElement("div", "share-people");
    share.peopleIds.forEach((id) => {
      const person = getPerson(id);
      people.appendChild(makeElement("span", "person-chip", person ? person.name : "Former teammate"));
    });
    card.appendChild(people);

    if (share.message) {
      card.appendChild(makeElement("p", "card-detail", share.message));
    }

    const actions = makeElement("div", "card-actions");
    const remove = makeElement("button", "icon-button", "Delete");
    remove.type = "button";
    remove.addEventListener("click", () => deleteShare(share.id));
    actions.appendChild(remove);
    card.appendChild(actions);

    elements.shareFeed.appendChild(card);
  });
}

function renderAll() {
  renderMetrics();
  renderPeopleControls();
  renderMaterialSelect();
  renderMaterials();
  renderGoals();
  renderShares();
}

async function addMaterial(event) {
  event.preventDefault();

  const file = elements.materialFile.files[0];
  const preview = await readImagePreview(file);

  state.materials.unshift({
    id: createId("material"),
    type: elements.materialType.value,
    title: elements.materialTitle.value.trim(),
    details: elements.materialDetails.value.trim(),
    fileName: file ? file.name : "",
    fileType: file ? file.type : "",
    fileSize: file ? file.size : 0,
    preview,
    createdAt: new Date().toISOString()
  });

  saveState();
  elements.materialForm.reset();
  renderAll();
}

function addGoal(event) {
  event.preventDefault();

  state.goals.unshift({
    id: createId("goal"),
    title: elements.goalTitle.value.trim(),
    ownerId: elements.goalOwner.value,
    done: false,
    createdAt: new Date().toISOString()
  });

  saveState();
  elements.goalForm.reset();
  renderAll();
}

function addShare(event) {
  event.preventDefault();

  const selectedPeople = [...elements.peopleGrid.querySelectorAll("input:checked")].map((input) => input.value);
  const material = state.materials.find((item) => item.id === elements.shareMaterial.value);

  if (!material) {
    alert("Add a material before creating a share packet.");
    return;
  }

  if (selectedPeople.length === 0) {
    alert("Choose at least one colleague to share with.");
    return;
  }

  state.shares.unshift({
    id: createId("share"),
    materialId: material.id,
    materialTitle: material.title,
    peopleIds: selectedPeople,
    message: elements.shareMessage.value.trim(),
    createdAt: new Date().toISOString()
  });

  saveState();
  elements.shareForm.reset();
  renderAll();
}

function addPerson(event) {
  event.preventDefault();

  state.people.push({
    id: createId("person"),
    name: elements.personName.value.trim(),
    role: elements.personRole.value.trim()
  });

  saveState();
  elements.personForm.reset();
  elements.personDialog.close();
  renderAll();
}

function deleteMaterial(id) {
  state.materials = state.materials.filter((material) => material.id !== id);
  state.shares = state.shares.filter((share) => share.materialId !== id);
  saveState();
  renderAll();
}

function deleteGoal(id) {
  state.goals = state.goals.filter((goal) => goal.id !== id);
  saveState();
  renderAll();
}

function deleteShare(id) {
  state.shares = state.shares.filter((share) => share.id !== id);
  saveState();
  renderAll();
}

function clearDoneGoals() {
  state.goals = state.goals.filter((goal) => !goal.done);
  saveState();
  renderAll();
}

function resetDemo() {
  state = structuredClone(defaultState);
  saveState();
  renderAll();
}

elements.materialForm.addEventListener("submit", addMaterial);
elements.libraryFilter.addEventListener("change", renderMaterials);
elements.goalForm.addEventListener("submit", addGoal);
elements.shareForm.addEventListener("submit", addShare);
elements.personForm.addEventListener("submit", addPerson);
elements.clearDoneGoals.addEventListener("click", clearDoneGoals);
elements.resetDemoButton.addEventListener("click", resetDemo);
elements.addPersonButton.addEventListener("click", () => {
  if (typeof elements.personDialog.showModal === "function") {
    elements.personDialog.showModal();
  } else {
    elements.personDialog.setAttribute("open", "");
  }
});
elements.cancelPersonButton.addEventListener("click", () => {
  elements.personForm.reset();
  elements.personDialog.close();
});
elements.tabButtons.forEach((button, index) => {
  button.addEventListener("click", () => {
    switchWorkspaceTab(button.dataset.tabTarget);
  });

  button.addEventListener("keydown", (event) => {
    const lastIndex = elements.tabButtons.length - 1;
    let nextIndex = index;

    if (event.key === "ArrowRight") {
      nextIndex = index === lastIndex ? 0 : index + 1;
    } else if (event.key === "ArrowLeft") {
      nextIndex = index === 0 ? lastIndex : index - 1;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = lastIndex;
    } else {
      return;
    }

    event.preventDefault();
    switchWorkspaceTab(elements.tabButtons[nextIndex].dataset.tabTarget, true);
  });
});

renderAll();
switchWorkspaceTab(["library", "goals", "sharing"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "library");
