const DIAGNOSTIC_DURATION_MS = 1200;

const initialState = {
  user: {
    name: "Guilherme silva",
    greetingName: "Guilherme",
    accountLabel: "Minha conta"
  },
  selectedVehicleId: "civic-touring",
  vehicles: [
    {
      id: "civic-touring",
      name: "Honda Civic",
      fullName: "Honda Civic Touring",
      trim: "Touring",
      year: 2024,
      powertrain: "Híbrido",
      plate: "ABC1D23",
      mileage: 31280,
      fuelPercent: 68,
      rangeKm: 460,
      alertStatus: "Nenhum alerta detectado",
      updatedLabel: "Atualizado há 2 min",
      contextLabel: "Em uso no painel",
      availableLabel: "Disponível"
    },
    {
      id: "hrv-exl",
      name: "Honda HR-V",
      fullName: "Honda HR-V EXL",
      trim: "EXL",
      year: 2023,
      powertrain: "Flex",
      plate: "DEF4G56",
      mileage: 18450,
      fuelPercent: 74,
      rangeKm: 410,
      alertStatus: "Nenhum alerta detectado",
      updatedLabel: "Atualizado há 2 min",
      contextLabel: "Em uso no painel",
      availableLabel: "Disponível"
    }
  ],
  maintenance: {
    subtitle: "Últimos serviços do seu Civic",
    nextServiceText: "Próxima revisão: 40.000 km",
    remainingText: "Faltam 8.720 km",
    records: [
      {
        id: "rev-30k",
        title: "Revisão de 30.000 km",
        description: "Óleo, filtros e inspeção geral",
        dateLabel: "12 out 2026",
        datetime: "2026-10-12",
        status: "Concluída"
      },
      {
        id: "rev-20k",
        title: "Revisão de 20.000 km",
        description: "Manutenção preventiva",
        dateLabel: "20 abr 2026",
        datetime: "2026-04-20",
        status: "Concluída"
      }
    ]
  },
  glasses: {
    name: "Vision 01",
    owner: "Óculos de guilherme",
    linkedVehicleText: "Vinculado ao Honda Civic",
    status: "Conectado",
    systemVersion: "2.4.1 · Atualizado",
    lastSync: "há 2 min",
    batteryPercent: 84,
    storageUsedGb: 18,
    storageTotalGb: 64
  }
};

function formatKm(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return "0 km";
  }
  return `${Math.max(0, Math.round(numeric)).toLocaleString("pt-BR")} km`;
}

function getSelectedVehicle(state) {
  return (
    state.vehicles.find((vehicle) => vehicle.id === state.selectedVehicleId) ||
    state.vehicles[0] ||
    null
  );
}

function createEl(tag, className, textContent) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (typeof textContent === "string") {
    el.textContent = textContent;
  }
  return el;
}

function createIcon(iconClass) {
  const icon = document.createElement("i");
  icon.className = `bi ${iconClass}`;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function ensureOverlayController() {
  let backdrop = document.getElementById("hvp-overlay-backdrop");
  if (backdrop) {
    return backdrop;
  }

  backdrop = createEl("div", "");
  backdrop.id = "hvp-overlay-backdrop";
  backdrop.hidden = true;
  backdrop.style.position = "fixed";
  backdrop.style.inset = "0";
  backdrop.style.zIndex = "50";
  backdrop.style.display = "none";
  backdrop.style.alignItems = "center";
  backdrop.style.justifyContent = "center";
  backdrop.style.padding = "16px";
  backdrop.style.backgroundColor = "rgba(7, 8, 10, 0.78)";
  backdrop.style.backdropFilter = "blur(8px)";

  const dialog = createEl("div", "selected-vehicle-card");
  dialog.id = "hvp-dialog-panel";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "hvp-dialog-title");
  dialog.style.width = "100%";
  dialog.style.maxWidth = "520px";
  dialog.style.maxHeight = "88vh";
  dialog.style.overflowY = "auto";
  dialog.style.gap = "20px";

  const header = createEl("div", "selected-vehicle-header");
  header.style.alignItems = "center";
  header.style.flexWrap = "nowrap";

  const title = createEl("h2", "device-name", "");
  title.id = "hvp-dialog-title";

  const closeBtn = createEl("button", "icon-button");
  closeBtn.type = "button";
  closeBtn.id = "hvp-dialog-close";
  closeBtn.setAttribute("aria-label", "Fechar janela");
  closeBtn.appendChild(createIcon("bi-x-lg"));

  header.append(title, closeBtn);

  const body = createEl("div", "");
  body.id = "hvp-dialog-body";
  body.style.display = "flex";
  body.style.flexDirection = "column";
  body.style.gap = "16px";

  dialog.append(header, body);
  backdrop.appendChild(dialog);
  document.body.appendChild(backdrop);

  let activeReturnFocusEl = null;
  let activeKeyHandler = null;

  function closeDialog() {
    backdrop.hidden = true;
    backdrop.style.display = "none";
    body.replaceChildren();
    if (activeKeyHandler) {
      document.removeEventListener("keydown", activeKeyHandler);
      activeKeyHandler = null;
    }
    if (activeReturnFocusEl && typeof activeReturnFocusEl.focus === "function") {
      activeReturnFocusEl.focus({ preventScroll: true });
    }
    activeReturnFocusEl = null;
  }

  closeBtn.addEventListener("click", closeDialog);

  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      closeDialog();
    }
  });

  backdrop.openDialog = function openDialog(options) {
    const { dialogTitle, contentBuilder, returnFocusTo, closeOnEscape = true } = options;

    activeReturnFocusEl = returnFocusTo || document.activeElement;
    title.textContent = dialogTitle || "";
    body.replaceChildren();

    if (typeof contentBuilder === "function") {
      contentBuilder(body, closeDialog);
    }

    backdrop.hidden = false;
    backdrop.style.display = "flex";

    if (activeKeyHandler) {
      document.removeEventListener("keydown", activeKeyHandler);
      activeKeyHandler = null;
    }

    if (closeOnEscape) {
      activeKeyHandler = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          closeDialog();
        }
      };
      document.addEventListener("keydown", activeKeyHandler);
    }

    const firstFocusable = body.querySelector(
      'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (firstFocusable && typeof firstFocusable.focus === "function") {
      firstFocusable.focus({ preventScroll: true });
    } else {
      closeBtn.focus({ preventScroll: true });
    }
  };

  return backdrop;
}

function ensureToastRegion() {
  let region = document.getElementById("hvp-status-toast");
  if (region) {
    return region;
  }

  region = createEl("div", "status-pill");
  region.id = "hvp-status-toast";
  region.setAttribute("role", "status");
  region.setAttribute("aria-live", "polite");
  region.hidden = true;
  region.style.position = "fixed";
  region.style.right = "24px";
  region.style.bottom = "24px";
  region.style.zIndex = "60";
  region.style.display = "none";
  region.style.padding = "10px 16px";
  region.style.boxShadow = "var(--shadow-sm)";

  document.body.appendChild(region);
  return region;
}

let toastTimerId = null;

function showStatusFeedback(message) {
  if (!message) {
    return;
  }
  const region = ensureToastRegion();
  region.textContent = message;
  region.hidden = false;
  region.style.display = "inline-flex";

  if (toastTimerId) {
    window.clearTimeout(toastTimerId);
  }

  toastTimerId = window.setTimeout(() => {
    region.hidden = true;
    region.style.display = "none";
  }, 3200);
}

function renderSelectedVehicle(state) {
  const section = document.getElementById("veiculo-selecionado");
  if (!section) {
    return;
  }

  const vehicle = getSelectedVehicle(state);
  if (!vehicle) {
    const titleEl = section.querySelector(".selected-vehicle-title");
    const specsEl = section.querySelector(".vehicle-specs");
    const metricValues = section.querySelectorAll(".metric-value");
    const statusNote = section.querySelector(".status-note span:last-child");

    if (titleEl) {
      titleEl.textContent = "Nenhum veículo selecionado";
    }
    if (specsEl) {
      specsEl.textContent = "Cadastre ou selecione um veículo na garagem";
    }
    metricValues.forEach((dd) => {
      dd.textContent = "—";
    });
    if (statusNote) {
      statusNote.textContent = "Sem veículo ativo no painel";
    }
    return;
  }

  const titleEl = section.querySelector(".selected-vehicle-title");
  if (titleEl) {
    titleEl.textContent = vehicle.name;
  }

  const specsEl = section.querySelector(".vehicle-specs");
  if (specsEl) {
    const parts = [vehicle.trim, String(vehicle.year), vehicle.powertrain, vehicle.plate].filter(Boolean);
    specsEl.replaceChildren();
    parts.forEach((part, index) => {
      if (index > 0) {
        const dot = createEl("span", "", "•");
        dot.setAttribute("aria-hidden", "true");
        specsEl.appendChild(dot);
      }
      specsEl.appendChild(createEl("span", "", part));
    });
  }

  const metricItems = section.querySelectorAll(".vehicle-metrics .metric-item");
  if (metricItems[0]) {
    const dd = metricItems[0].querySelector(".metric-value");
    if (dd) {
      dd.replaceChildren(
        document.createTextNode(`${Math.max(0, Math.round(vehicle.mileage)).toLocaleString("pt-BR")} `),
        createEl("span", "metric-unit", "km")
      );
    }
  }
  if (metricItems[1]) {
    const dd = metricItems[1].querySelector(".metric-value");
    if (dd) {
      dd.replaceChildren(
        document.createTextNode(`${Math.max(0, Math.min(100, Math.round(vehicle.fuelPercent)))} `),
        createEl("span", "metric-unit", "%")
      );
    }
  }
  if (metricItems[2]) {
    const dd = metricItems[2].querySelector(".metric-value");
    if (dd) {
      dd.replaceChildren(
        document.createTextNode(`${Math.max(0, Math.round(vehicle.rangeKm)).toLocaleString("pt-BR")} `),
        createEl("span", "metric-unit", "km")
      );
    }
  }

  const alertTextEl = section.querySelector(".selected-vehicle-footer .status-note span:last-child");
  if (alertTextEl) {
    alertTextEl.textContent = vehicle.alertStatus;
  }

  const updatedEl = section.querySelector(".selected-vehicle-footer .updated-note");
  if (updatedEl) {
    updatedEl.textContent = vehicle.updatedLabel;
  }

  const maintenanceSubtitle = document.querySelector("#historico-manutencao .section-subtitle");
  if (maintenanceSubtitle) {
    const shortName = vehicle.name.replace(/^Honda\s+/i, "");
    maintenanceSubtitle.textContent = `Últimos serviços do seu ${shortName}`;
  }

  const linkedVehicleEl = document.querySelector("#oculos-inteligentes .device-link-info");
  if (linkedVehicleEl) {
    linkedVehicleEl.textContent = `Vinculado ao ${vehicle.name}`;
  }
}

function buildVehicleCardElement(vehicle, isSelected, totalVehicles) {
  const article = createEl("article", isSelected ? "vehicle-card is-selected" : "vehicle-card");
  article.dataset.vehicleId = vehicle.id;
  article.setAttribute("aria-label", vehicle.fullName || vehicle.name);

  const top = createEl("header", "vehicle-card-top");
  const titleGroup = createEl("div", "vehicle-card-title-group");
  const textCol = createEl("div", "");

  const heading = createEl("h3", "vehicle-card-name", vehicle.fullName || vehicle.name);
  const meta = createEl("p", "vehicle-card-meta");
  const metaItems = [String(vehicle.year), vehicle.powertrain, vehicle.plate].filter(Boolean);
  metaItems.forEach((item, index) => {
    if (index > 0) {
      const dot = createEl("span", "", "•");
      dot.setAttribute("aria-hidden", "true");
      meta.appendChild(dot);
    }
    meta.appendChild(createEl("span", "", item));
  });

  textCol.append(heading, meta);
  titleGroup.appendChild(textCol);

  const actionsWrap = createEl("div", "");
  actionsWrap.style.display = "inline-flex";
  actionsWrap.style.alignItems = "center";
  actionsWrap.style.gap = "8px";
  actionsWrap.style.flexWrap = "wrap";

  if (isSelected) {
    const pill = createEl("span", "status-pill is-selected");
    pill.append(createIcon("bi-check2"), createEl("span", "", "Selecionado"));
    actionsWrap.appendChild(pill);
  } else {
    const selectBtn = createEl("button", "btn-secondary select-vehicle-btn");
    selectBtn.type = "button";
    selectBtn.dataset.selectVehicle = vehicle.id;
    selectBtn.appendChild(createEl("span", "", "Selecionar"));
    actionsWrap.appendChild(selectBtn);
  }

  if (totalVehicles > 1) {
    const removeBtn = createEl("button", "icon-button remove-vehicle-btn");
    removeBtn.type = "button";
    removeBtn.dataset.removeVehicle = vehicle.id;
    removeBtn.setAttribute("aria-label", `Remover ${vehicle.fullName || vehicle.name}`);
    removeBtn.appendChild(createIcon("bi-trash"));
    actionsWrap.appendChild(removeBtn);
  }

  top.append(titleGroup, actionsWrap);

  const bottom = createEl("footer", "vehicle-card-bottom");
  const mileage = createEl("span", "vehicle-card-mileage", formatKm(vehicle.mileage));
  const statusLabel = createEl(
    "span",
    isSelected ? "vehicle-card-context" : "vehicle-card-status",
    isSelected ? vehicle.contextLabel || "Em uso no painel" : vehicle.availableLabel || "Disponível"
  );

  bottom.append(mileage, statusLabel);
  article.append(top, bottom);
  return article;
}

function renderGarage(state) {
  const garageSection = document.getElementById("meus-veiculos");
  if (!garageSection) {
    return;
  }

  const subtitle = garageSection.querySelector(".section-subtitle");
  if (subtitle) {
    const count = state.vehicles.length;
    subtitle.textContent = `${count} ${count === 1 ? "veículo cadastrado" : "veículos cadastrados"}`;
  }

  const grid = garageSection.querySelector(".vehicles-grid");
  if (!grid) {
    return;
  }

  grid.replaceChildren();

  if (state.vehicles.length === 0) {
    const emptyCard = createEl("article", "vehicle-card");
    const emptyTitle = createEl("h3", "vehicle-card-name", "Nenhum veículo cadastrado");
    const emptyDesc = createEl(
      "p",
      "vehicle-card-meta",
      "Utilize o botão Adicionar veículo para cadastrar um veículo na plataforma."
    );
    emptyCard.append(emptyTitle, emptyDesc);
    grid.appendChild(emptyCard);
    return;
  }

  state.vehicles.forEach((vehicle) => {
    const isSelected = vehicle.id === state.selectedVehicleId;
    grid.appendChild(buildVehicleCardElement(vehicle, isSelected, state.vehicles.length));
  });
}

function syncAllViews(state) {
  if (!state.vehicles.some((v) => v.id === state.selectedVehicleId)) {
    state.selectedVehicleId = state.vehicles.length > 0 ? state.vehicles[0].id : null;
  }
  renderSelectedVehicle(state);
  renderGarage(state);
}

function initNavigation() {
  const navLinks = Array.from(document.querySelectorAll(".primary-nav .nav-link[href^='#']"));
  if (navLinks.length === 0) {
    return;
  }

  const sectionMap = new Map();
  navLinks.forEach((link) => {
    const targetId = link.getAttribute("href").slice(1);
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      sectionMap.set(targetId, { link, section: targetEl });
    }
  });

  function setActiveLink(activeId) {
    sectionMap.forEach(({ link }, id) => {
      const isCurrent = id === activeId;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetId = link.getAttribute("href").slice(1);
      const entry = sectionMap.get(targetId);
      if (!entry) {
        return;
      }
      event.preventDefault();
      setActiveLink(targetId);
      entry.section.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  if ("IntersectionObserver" in window && sectionMap.size > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveLink(visible[0].target.id);
        }
      },
      {
        rootMargin: "-18% 0px -65% 0px",
        threshold: 0
      }
    );

    sectionMap.forEach(({ section }) => observer.observe(section));
  }
}

function openAddVehicleDialog(state, overlay) {
  const addBtn = document.getElementById("add-vehicle-btn");

  overlay.openDialog({
    dialogTitle: "Adicionar veículo",
    returnFocusTo: addBtn,
    contentBuilder(container, closeDialog) {
      const form = createEl("form", "");
      form.style.display = "flex";
      form.style.flexDirection = "column";
      form.style.gap = "14px";
      form.noValidate = true;

      const fieldsConfig = [
        { id: "hvp-v-model", name: "model", label: "Modelo", placeholder: "Ex.: Honda Accord", type: "text" },
        { id: "hvp-v-year", name: "year", label: "Ano", placeholder: "Ex.: 2025", type: "number" },
        {
          id: "hvp-v-powertrain",
          name: "powertrain",
          label: "Motorização",
          placeholder: "Ex.: Híbrido",
          type: "text"
        },
        {
          id: "hvp-v-plate",
          name: "plate",
          label: "Identificação (Placa)",
          placeholder: "Ex.: XYZ9A87",
          type: "text"
        },
        {
          id: "hvp-v-mileage",
          name: "mileage",
          label: "Quilometragem (km)",
          placeholder: "Ex.: 12000",
          type: "number"
        }
      ];

      const inputs = {};

      fieldsConfig.forEach((cfg) => {
        const wrapper = createEl("div", "");
        wrapper.style.display = "flex";
        wrapper.style.flexDirection = "column";
        wrapper.style.gap = "6px";

        const label = createEl("label", "label-text", cfg.label);
        label.htmlFor = cfg.id;

        const input = createEl("input", "form-input");
        input.id = cfg.id;
        input.name = cfg.name;
        input.type = cfg.type;
        input.placeholder = cfg.placeholder;
        input.style.minHeight = "40px";
        input.style.padding = "8px 12px";
        input.style.fontSize = "var(--font-size-caption)";

        inputs[cfg.name] = input;
        wrapper.append(label, input);
        form.appendChild(wrapper);
      });

      const errorText = createEl("p", "helper-text", "");
      errorText.id = "hvp-add-vehicle-error";
      errorText.setAttribute("role", "alert");
      errorText.style.color = "var(--color-text-primary)";
      errorText.hidden = true;

      const actions = createEl("div", "device-actions");
      actions.style.marginTop = "4px";

      const cancelBtn = createEl("button", "btn-secondary", "Cancelar");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", closeDialog);

      const submitBtn = createEl("button", "btn-primary", "Salvar veículo");
      submitBtn.type = "submit";

      actions.append(cancelBtn, submitBtn);
      form.append(errorText, actions);

      form.addEventListener("submit", (event) => {
        event.preventDefault();

        const model = inputs.model.value.trim();
        const yearNum = Number(inputs.year.value.trim());
        const powertrain = inputs.powertrain.value.trim();
        const plate = inputs.plate.value.trim().toUpperCase();
        const mileageNum = Number(inputs.mileage.value.trim());

        if (!model || !powertrain || !plate) {
          errorText.textContent = "Preencha modelo, motorização e identificação do veículo.";
          errorText.hidden = false;
          return;
        }

        if (!Number.isInteger(yearNum) || yearNum < 1980 || yearNum > 2030) {
          errorText.textContent = "Informe um ano válido entre 1980 e 2030.";
          errorText.hidden = false;
          inputs.year.focus();
          return;
        }

        if (!Number.isFinite(mileageNum) || mileageNum < 0) {
          errorText.textContent = "Informe uma quilometragem válida (0 ou maior).";
          errorText.hidden = false;
          inputs.mileage.focus();
          return;
        }

        errorText.hidden = true;

        const newId = `veh-${Date.now()}`;
        const newVehicle = {
          id: newId,
          name: model,
          fullName: model,
          trim: "",
          year: yearNum,
          powertrain,
          plate,
          mileage: Math.round(mileageNum),
          fuelPercent: 75,
          rangeKm: 420,
          alertStatus: "Nenhum alerta detectado",
          updatedLabel: "Atualizado agora",
          contextLabel: "Em uso no painel",
          availableLabel: "Disponível"
        };

        state.vehicles.push(newVehicle);
        syncAllViews(state);
        closeDialog();
        showStatusFeedback(`${newVehicle.fullName} adicionado à garagem.`);
      });

      container.appendChild(form);
    }
  });
}

function openRemoveVehicleDialog(state, vehicleId, overlay, triggerEl) {
  const targetVehicle = state.vehicles.find((v) => v.id === vehicleId);
  if (!targetVehicle) {
    return;
  }

  if (state.vehicles.length <= 1) {
    showStatusFeedback("É necessário manter ao menos um veículo cadastrado.");
    return;
  }

  overlay.openDialog({
    dialogTitle: "Remover veículo",
    returnFocusTo: triggerEl,
    contentBuilder(container, closeDialog) {
      const desc = createEl(
        "p",
        "section-subtitle",
        `Deseja realmente remover ${targetVehicle.fullName || targetVehicle.name} (${targetVehicle.plate}) da sua garagem?`
      );

      const actions = createEl("div", "device-actions");

      const cancelBtn = createEl("button", "btn-secondary", "Cancelar");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", closeDialog);

      const confirmBtn = createEl("button", "btn-primary", "Confirmar remoção");
      confirmBtn.type = "button";
      confirmBtn.addEventListener("click", () => {
        const wasSelected = state.selectedVehicleId === targetVehicle.id;
        state.vehicles = state.vehicles.filter((v) => v.id !== targetVehicle.id);

        if (wasSelected && state.vehicles.length > 0) {
          state.selectedVehicleId = state.vehicles[0].id;
        }

        syncAllViews(state);
        closeDialog();
        const activeVehicle = getSelectedVehicle(state);
        showStatusFeedback(
          activeVehicle
            ? `Veículo removido. Ativo no painel: ${activeVehicle.name}.`
            : "Veículo removido."
        );
      });

      actions.append(cancelBtn, confirmBtn);
      container.append(desc, actions);
    }
  });
}

function initGarage(state, overlay) {
  const garageSection = document.getElementById("meus-veiculos");
  const switchBtn = document.getElementById("switch-vehicle-btn");
  const addBtn = document.getElementById("add-vehicle-btn");

  if (switchBtn) {
    switchBtn.addEventListener("click", () => {
      if (state.vehicles.length <= 1) {
        showStatusFeedback("Apenas um veículo cadastrado no momento.");
        return;
      }
      const currentIndex = state.vehicles.findIndex((v) => v.id === state.selectedVehicleId);
      const nextIndex = (currentIndex + 1) % state.vehicles.length;
      state.selectedVehicleId = state.vehicles[nextIndex].id;
      syncAllViews(state);
      showStatusFeedback(`Veículo selecionado: ${state.vehicles[nextIndex].fullName || state.vehicles[nextIndex].name}.`);
    });
  }

  if (addBtn) {
    addBtn.addEventListener("click", () => {
      openAddVehicleDialog(state, overlay);
    });
  }

  if (garageSection) {
    garageSection.addEventListener("click", (event) => {
      const selectBtn = event.target.closest("[data-select-vehicle]");
      if (selectBtn) {
        const idToSelect = selectBtn.getAttribute("data-select-vehicle");
        const found = state.vehicles.find((v) => v.id === idToSelect);
        if (found) {
          state.selectedVehicleId = found.id;
          syncAllViews(state);
          showStatusFeedback(`Veículo selecionado: ${found.fullName || found.name}.`);
        }
        return;
      }

      const removeBtn = event.target.closest("[data-remove-vehicle]");
      if (removeBtn) {
        const idToRemove = removeBtn.getAttribute("data-remove-vehicle");
        openRemoveVehicleDialog(state, idToRemove, overlay, removeBtn);
      }
    });
  }
}

function initMaintenance(state, overlay) {
  const viewHistoryBtn = document.getElementById("view-history-btn");
  if (!viewHistoryBtn) {
    return;
  }

  viewHistoryBtn.addEventListener("click", () => {
    overlay.openDialog({
      dialogTitle: "Histórico de manutenção",
      returnFocusTo: viewHistoryBtn,
      contentBuilder(container, closeDialog) {
        const subtitle = createEl("p", "section-subtitle", state.maintenance.subtitle);
        container.appendChild(subtitle);

        state.maintenance.records.forEach((record) => {
          const item = createEl("div", "gauge-block");
          const title = createEl("p", "service-name", record.title);
          const desc = createEl("p", "service-description", record.description);
          const meta = createEl("p", "vehicle-card-meta", `${record.dateLabel} · ${record.status}`);
          item.append(title, desc, meta);
          container.appendChild(item);
        });

        const footerNote = createEl(
          "p",
          "vehicle-card-meta",
          `${state.maintenance.nextServiceText} · ${state.maintenance.remainingText}`
        );

        const doneBtn = createEl("button", "btn-primary", "Fechar");
        doneBtn.type = "button";
        doneBtn.addEventListener("click", closeDialog);

        container.append(footerNote, doneBtn);
      }
    });
  });
}

function initGlasses(state, overlay) {
  const manageBtn = document.getElementById("manage-device-btn");
  const diagnosticBtn = document.getElementById("start-diagnostic-btn");

  if (manageBtn) {
    manageBtn.addEventListener("click", () => {
      overlay.openDialog({
        dialogTitle: state.glasses.name,
        returnFocusTo: manageBtn,
        contentBuilder(container, closeDialog) {
          const activeVehicle = getSelectedVehicle(state);
          const linkedLabel = activeVehicle
            ? `Vinculado ao ${activeVehicle.name}`
            : state.glasses.linkedVehicleText;

          const infoRows = [
            ["Identificação", state.glasses.owner],
            ["Associação", linkedLabel],
            ["Estado", state.glasses.status],
            ["Versão do sistema", state.glasses.systemVersion],
            ["Última sincronização", state.glasses.lastSync],
            ["Bateria", `${state.glasses.batteryPercent}%`],
            [
              "Armazenamento",
              `${state.glasses.storageUsedGb} de ${state.glasses.storageTotalGb} GB`
            ]
          ];

          const dl = createEl("dl", "device-meta");
          dl.style.borderTop = "0";
          dl.style.paddingTop = "0";
          dl.style.gap = "10px";

          infoRows.forEach(([labelText, valueText]) => {
            const row = createEl("div", "meta-row");
            row.append(createEl("dt", "", labelText), createEl("dd", "", valueText));
            dl.appendChild(row);
          });

          const closeAction = createEl("button", "btn-primary", "Fechar");
          closeAction.type = "button";
          closeAction.addEventListener("click", closeDialog);

          container.append(dl, closeAction);
        }
      });
    });
  }

  let isRunningDiagnostic = false;

  if (diagnosticBtn) {
    diagnosticBtn.addEventListener("click", () => {
      if (isRunningDiagnostic) {
        return;
      }

      isRunningDiagnostic = true;
      diagnosticBtn.disabled = true;
      diagnosticBtn.setAttribute("aria-busy", "true");

      const originalLabel = diagnosticBtn.textContent.trim() || "Iniciar diagnóstico";
      diagnosticBtn.textContent = "Processando diagnóstico...";

      overlay.openDialog({
        dialogTitle: "Diagnóstico demonstrativo",
        returnFocusTo: diagnosticBtn,
        closeOnEscape: false,
        contentBuilder(container, closeDialog) {
          const statusMsg = createEl(
            "p",
            "section-subtitle",
            `Executando verificação demonstrativa do ${state.glasses.name}...`
          );
          const meter = createEl("meter", "gauge-meter");
          meter.min = 0;
          meter.max = 100;
          meter.value = 50;
          meter.textContent = "50%";

          container.append(statusMsg, meter);

          window.setTimeout(() => {
            meter.value = 100;
            meter.textContent = "100%";
            statusMsg.textContent =
              "Verificação demonstrativa concluída. Nenhuma leitura real de sensores foi executada.";

            const returnBtn = createEl("button", "btn-primary", "Retornar ao dashboard");
            returnBtn.type = "button";
            returnBtn.addEventListener("click", closeDialog);
            container.appendChild(returnBtn);
            returnBtn.focus({ preventScroll: true });

            isRunningDiagnostic = false;
            diagnosticBtn.disabled = false;
            diagnosticBtn.removeAttribute("aria-busy");
            diagnosticBtn.textContent = originalLabel;
          }, DIAGNOSTIC_DURATION_MS);
        }
      });
    });
  }
}

function initHeaderControls(state, overlay) {
  const notificationsBtn = document.getElementById("notifications-btn");
  const profileBtn = document.getElementById("profile-btn");

  if (notificationsBtn) {
    notificationsBtn.addEventListener("click", () => {
      overlay.openDialog({
        dialogTitle: "Notificações",
        returnFocusTo: notificationsBtn,
        contentBuilder(container, closeDialog) {
          const msg = createEl(
            "p",
            "section-subtitle",
            "Não há novas notificações no momento (ambiente demonstrativo)."
          );
          const btn = createEl("button", "btn-secondary", "Fechar");
          btn.type = "button";
          btn.addEventListener("click", closeDialog);
          container.append(msg, btn);
        }
      });
    });
  }

  if (profileBtn) {
    profileBtn.addEventListener("click", () => {
      overlay.openDialog({
        dialogTitle: "Conta",
        returnFocusTo: profileBtn,
        contentBuilder(container, closeDialog) {
          const dl = createEl("dl", "device-meta");
          dl.style.borderTop = "0";
          dl.style.paddingTop = "0";
          dl.style.gap = "10px";

          const nameRow = createEl("div", "meta-row");
          nameRow.append(createEl("dt", "", "Usuário"), createEl("dd", "", state.user.name));

          const accountRow = createEl("div", "meta-row");
          accountRow.append(createEl("dt", "", "Tipo"), createEl("dd", "", state.user.accountLabel));

          const noteRow = createEl("div", "meta-row");
          noteRow.append(
            createEl("dt", "", "Ambiente"),
            createEl("dd", "", "Demonstração local sem autenticação")
          );

          dl.append(nameRow, accountRow, noteRow);

          const btn = createEl("button", "btn-primary", "Fechar");
          btn.type = "button";
          btn.addEventListener("click", closeDialog);

          container.append(dl, btn);
        }
      });
    });
  }
}

function initHomePage() {
  try {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }

    const state = {
      user: { ...initialState.user },
      selectedVehicleId: initialState.selectedVehicleId,
      vehicles: initialState.vehicles.map((v) => ({ ...v })),
      maintenance: {
        ...initialState.maintenance,
        records: initialState.maintenance.records.map((r) => ({ ...r }))
      },
      glasses: { ...initialState.glasses }
    };

    const overlay = ensureOverlayController();
    ensureToastRegion();

    syncAllViews(state);
    initNavigation();
    initGarage(state, overlay);
    initMaintenance(state, overlay);
    initGlasses(state, overlay);
    initHeaderControls(state, overlay);
  } catch (_) {
    return;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initHomePage, { once: true });
} else {
  initHomePage();
}