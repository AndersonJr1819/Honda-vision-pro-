const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HAS_UPPER_AND_LOWER = /(?=.*[a-z])(?=.*[A-Z])/;
const HAS_NUMBER_AND_SYMBOL = /(?=.*\d)(?=.*[^A-Za-z0-9])/;

const MESSAGES = {
  fullNameRequired: "Informe o seu nome completo.",
  emailRequired: "Informe o seu endereço de e-mail.",
  emailInvalid: "Informe um endereço de e-mail válido.",
  passwordRequired: "Crie uma senha.",
  passwordCriteriaMissing: (missingLabels) => `A senha precisa atender: ${missingLabels.join(", ").toLowerCase()}.`,
  confirmPasswordRequired: "Confirme a sua senha.",
  passwordMismatch: "As senhas não correspondem.",
  passwordMatch: "As senhas correspondem.",
  registerUnavailable: "O cadastro ainda não está conectado ao servidor nesta etapa do projeto.",
  linkUnavailable: (label) => `A seção de ${label.toLowerCase()} ainda não está disponível nesta etapa.`
};

function getFeedbackRegion(container) {
  let region = container.querySelector(".register-feedback");
  if (!region) {
    region = document.createElement("p");
    region.className = "register-feedback caption-text";
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-atomic", "true");
    container.appendChild(region);
  }
  return region;
}

function getFieldErrorElement(field) {
  let errorEl = field.querySelector(".field-error");
  if (!errorEl) {
    errorEl = document.createElement("span");
    errorEl.className = "field-error helper-text";
    errorEl.setAttribute("role", "alert");
    const wrapper = field.querySelector(".input-wrapper");
    if (wrapper) {
      wrapper.insertAdjacentElement("afterend", errorEl);
    } else {
      field.appendChild(errorEl);
    }
  }
  return errorEl;
}

function getFieldStatusElement(field) {
  let statusEl = field.querySelector(".field-status");
  if (!statusEl) {
    statusEl = document.createElement("span");
    statusEl.className = "field-status helper-text";
    statusEl.setAttribute("aria-live", "polite");
    const wrapper = field.querySelector(".input-wrapper");
    if (wrapper) {
      wrapper.insertAdjacentElement("afterend", statusEl);
    } else {
      field.appendChild(statusEl);
    }
  }
  return statusEl;
}

function setFieldError(input, message) {
  if (!input) {
    return;
  }

  const field = input.closest(".form-field");
  const hasError = Boolean(message);

  input.setAttribute("aria-invalid", hasError ? "true" : "false");
  input.classList.toggle("is-invalid", hasError);

  if (field) {
    field.classList.toggle("has-error", hasError);
    const errorEl = getFieldErrorElement(field);
    const errorId = input.id ? `${input.id}-error` : "";

    if (errorId) {
      errorEl.id = errorId;
    }

    errorEl.textContent = message || "";
    errorEl.hidden = !hasError;
  }
}

function setFieldStatus(input, message, isMatch = false) {
  if (!input) {
    return;
  }

  const field = input.closest(".form-field");
  if (!field) {
    return;
  }

  const statusEl = getFieldStatusElement(field);
  const hasMessage = Boolean(message);

  statusEl.textContent = message || "";
  statusEl.hidden = !hasMessage;
  statusEl.classList.toggle("is-met", hasMessage && isMatch);
  input.classList.toggle("is-valid", hasMessage && isMatch);
}

function updateToggleIcon(button, isVisible) {
  const showIcon = button.dataset.iconShow || "eye";
  const hideIcon = button.dataset.iconHide || "eye-off";
  const targetIcon = isVisible ? hideIcon : showIcon;
  const currentIcon = button.querySelector("[data-lucide], svg");

  if (!currentIcon) {
    return;
  }

  const nextIcon = document.createElement("i");
  nextIcon.setAttribute("data-lucide", targetIcon);
  nextIcon.setAttribute("aria-hidden", "true");
  currentIcon.replaceWith(nextIcon);

  if (window.lucide && typeof window.lucide.createIcons === "function") {
    try {
      window.lucide.createIcons({ nodes: [nextIcon] });
    } catch (_) {
      window.lucide.createIcons();
    }
  }
}

function bindPasswordToggles(container) {
  if (!container) {
    return;
  }

  const toggles = container.querySelectorAll(".password-toggle");

  toggles.forEach((button) => {
    const targetId = button.dataset.togglePassword || button.getAttribute("aria-controls");
    const input = targetId ? document.getElementById(targetId) : null;

    if (!input) {
      return;
    }

    const baseLabel = (button.getAttribute("aria-label") || "senha")
      .replace(/^mostrar\s+/i, "")
      .replace(/^ocultar\s+/i, "")
      .trim();

    button.addEventListener("click", () => {
      const shouldShow = input.type === "password";
      input.type = shouldShow ? "text" : "password";
      button.setAttribute("aria-pressed", String(shouldShow));
      button.setAttribute("aria-label", `${shouldShow ? "Ocultar" : "Mostrar"} ${baseLabel}`);
      button.classList.toggle("is-active", shouldShow);
      updateToggleIcon(button, shouldShow);
      input.focus();
    });
  });
}

function evaluatePasswordCriteria(password) {
  const value = password || "";
  return [
    {
      key: "length",
      met: value.length >= 8,
      label: "Pelo menos 8 caracteres"
    },
    {
      key: "casing",
      met: HAS_UPPER_AND_LOWER.test(value),
      label: "Letras maiúsculas e minúsculas"
    },
    {
      key: "number-symbol",
      met: HAS_NUMBER_AND_SYMBOL.test(value),
      label: "Ao menos um número e um símbolo"
    }
  ];
}

function updatePasswordRequirementsUI(requirementsList, password, markUnmetAsInvalid = false) {
  const criteria = evaluatePasswordCriteria(password);
  const hasAnyInput = Boolean(password && password.length > 0);

  if (requirementsList) {
    criteria.forEach((criterion) => {
      const item = requirementsList.querySelector(`[data-requirement="${criterion.key}"]`);
      if (!item) {
        return;
      }

      item.classList.remove("is-pending", "is-met", "is-invalid");

      if (criterion.met) {
        item.classList.add("is-met");
        item.setAttribute("aria-label", `${criterion.label}: atendido`);
      } else if (markUnmetAsInvalid && hasAnyInput) {
        item.classList.add("is-invalid");
        item.setAttribute("aria-label", `${criterion.label}: não atendido`);
      } else {
        item.classList.add("is-pending");
        item.setAttribute("aria-label", `${criterion.label}: pendente`);
      }
    });
  }

  return criteria;
}

function validateFullName(input) {
  if (!input) {
    return true;
  }

  const value = input.value.trim();
  if (!value) {
    setFieldError(input, MESSAGES.fullNameRequired);
    return false;
  }

  setFieldError(input, "");
  return true;
}

function validateEmail(input) {
  if (!input) {
    return true;
  }

  const value = input.value.trim();
  if (!value) {
    setFieldError(input, MESSAGES.emailRequired);
    return false;
  }

  if (input.validity && (input.validity.valueMissing || input.validity.typeMismatch)) {
    setFieldError(input, input.validity.valueMissing ? MESSAGES.emailRequired : MESSAGES.emailInvalid);
    return false;
  }

  if (!EMAIL_PATTERN.test(value)) {
    setFieldError(input, MESSAGES.emailInvalid);
    return false;
  }

  setFieldError(input, "");
  return true;
}

function validatePassword(input, requirementsList, markUnmetAsInvalid = false) {
  if (!input) {
    return true;
  }

  const value = input.value;
  const criteria = updatePasswordRequirementsUI(requirementsList, value, markUnmetAsInvalid);

  if (!value) {
    setFieldError(input, MESSAGES.passwordRequired);
    return false;
  }

  const unmet = criteria.filter((item) => !item.met).map((item) => item.label);
  if (unmet.length > 0) {
    setFieldError(input, MESSAGES.passwordCriteriaMissing(unmet));
    return false;
  }

  setFieldError(input, "");
  return true;
}

function validateConfirmPassword(confirmInput, passwordInput, requireNonEmpty = false) {
  if (!confirmInput || !passwordInput) {
    return true;
  }

  const passwordValue = passwordInput.value;
  const confirmValue = confirmInput.value;

  if (!confirmValue) {
    setFieldStatus(confirmInput, "", false);
    if (requireNonEmpty) {
      setFieldError(confirmInput, MESSAGES.confirmPasswordRequired);
      return false;
    }
    setFieldError(confirmInput, "");
    return !requireNonEmpty;
  }

  if (!passwordValue || confirmValue !== passwordValue) {
    setFieldStatus(confirmInput, "", false);
    setFieldError(confirmInput, MESSAGES.passwordMismatch);
    return false;
  }

  setFieldError(confirmInput, "");
  setFieldStatus(confirmInput, MESSAGES.passwordMatch, true);
  return true;
}

function showStatusMessage(feedbackRegion, message, stateClass = "is-info") {
  if (!feedbackRegion) {
    return;
  }

  feedbackRegion.textContent = message;
  feedbackRegion.classList.remove("is-info", "is-error");
  feedbackRegion.classList.add(stateClass);
  feedbackRegion.hidden = !message;
}

function setSubmittingState(form, submitButton, isSubmitting) {
  form.setAttribute("aria-busy", String(isSubmitting));
  if (submitButton) {
    submitButton.disabled = isSubmitting;
    submitButton.classList.toggle("is-loading", isSubmitting);
  }
}

function bindFormValidationAndSubmission(elements, feedbackRegion) {
  const {
    form,
    fullNameInput,
    emailInput,
    passwordInput,
    confirmPasswordInput,
    requirementsList
  } = elements;

  if (!form) {
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  let isProcessing = false;

  updatePasswordRequirementsUI(requirementsList, passwordInput ? passwordInput.value : "", false);

  if (fullNameInput) {
    fullNameInput.addEventListener("input", () => {
      if (fullNameInput.getAttribute("aria-invalid") === "true") {
        validateFullName(fullNameInput);
      }
      showStatusMessage(feedbackRegion, "");
    });

    fullNameInput.addEventListener("blur", () => {
      if (fullNameInput.value.trim() || fullNameInput.getAttribute("aria-invalid") === "true") {
        validateFullName(fullNameInput);
      }
    });
  }

  if (emailInput) {
    emailInput.addEventListener("input", () => {
      if (emailInput.getAttribute("aria-invalid") === "true") {
        validateEmail(emailInput);
      }
      showStatusMessage(feedbackRegion, "");
    });

    emailInput.addEventListener("blur", () => {
      if (emailInput.value.trim() || emailInput.getAttribute("aria-invalid") === "true") {
        validateEmail(emailInput);
      }
    });
  }

  if (passwordInput) {
    passwordInput.addEventListener("input", () => {
      const shouldShowError = passwordInput.getAttribute("aria-invalid") === "true";
      validatePassword(passwordInput, requirementsList, shouldShowError);
      updatePasswordRequirementsUI(requirementsList, passwordInput.value, shouldShowError);

      if (confirmPasswordInput && confirmPasswordInput.value) {
        validateConfirmPassword(confirmPasswordInput, passwordInput, false);
      }
      showStatusMessage(feedbackRegion, "");
    });

    passwordInput.addEventListener("blur", () => {
      if (passwordInput.value || passwordInput.getAttribute("aria-invalid") === "true") {
        validatePassword(passwordInput, requirementsList, true);
      }
    });
  }

  if (confirmPasswordInput && passwordInput) {
    confirmPasswordInput.addEventListener("input", () => {
      validateConfirmPassword(confirmPasswordInput, passwordInput, false);
      showStatusMessage(feedbackRegion, "");
    });

    confirmPasswordInput.addEventListener("blur", () => {
      if (confirmPasswordInput.value || confirmPasswordInput.getAttribute("aria-invalid") === "true") {
        validateConfirmPassword(confirmPasswordInput, passwordInput, false);
      }
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (isProcessing) {
      return;
    }

    isProcessing = true;
    setSubmittingState(form, submitButton, true);

    try {
      const isNameValid = validateFullName(fullNameInput);
      const isEmailValid = validateEmail(emailInput);
      const isPasswordValid = validatePassword(passwordInput, requirementsList, true);
      const isConfirmValid = validateConfirmPassword(confirmPasswordInput, passwordInput, true);

      const results = [
        { valid: isNameValid, input: fullNameInput },
        { valid: isEmailValid, input: emailInput },
        { valid: isPasswordValid, input: passwordInput },
        { valid: isConfirmValid, input: confirmPasswordInput }
      ];

      const firstInvalid = results.find((item) => !item.valid);

      if (firstInvalid) {
        if (firstInvalid.input && typeof firstInvalid.input.focus === "function") {
          firstInvalid.input.focus();
        }
        showStatusMessage(feedbackRegion, "", "is-error");
        return;
      }

      showStatusMessage(feedbackRegion, MESSAGES.registerUnavailable, "is-info");
    } finally {
      isProcessing = false;
      setSubmittingState(form, submitButton, false);
    }
  });
}

function bindPlaceholderAgreementLinks(container, feedbackRegion) {
  if (!container) {
    return;
  }

  const links = container.querySelectorAll(".agreement-link");
  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || href.trim().startsWith("#")) {
        event.preventDefault();
      }
      const label = (link.textContent || "documento").trim();
      showStatusMessage(feedbackRegion, MESSAGES.linkUnavailable(label), "is-info");
    });
  });
}

function initRegisterPage() {
  const registerSection = document.querySelector(".register-section") || document;
  const registerContent = registerSection.querySelector(".register-content") || document.querySelector(".register-content");
  const form = registerSection.querySelector(".register-form") || document.querySelector(".register-form");

  if (!registerContent || !form) {
    return;
  }

  const elements = {
    form,
    fullNameInput: form.querySelector("#full-name"),
    emailInput: form.querySelector("#email"),
    passwordInput: form.querySelector("#password"),
    confirmPasswordInput: form.querySelector("#confirm-password"),
    requirementsList: form.querySelector(".password-requirements-list")
  };

  const feedbackRegion = getFeedbackRegion(registerContent);
  showStatusMessage(feedbackRegion, "");

  [elements.fullNameInput, elements.emailInput, elements.passwordInput, elements.confirmPasswordInput].forEach((input) => {
    if (input) {
      input.setAttribute("aria-invalid", "false");
    }
  });

  bindPasswordToggles(form);
  bindFormValidationAndSubmission(elements, feedbackRegion);
  bindPlaceholderAgreementLinks(registerContent, feedbackRegion);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initRegisterPage, { once: true });
} else {
  initRegisterPage();
}