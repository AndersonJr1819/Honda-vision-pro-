const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FEEDBACK_MESSAGES = {
  emailRequired: "Informe o seu endereço de e-mail.",
  emailInvalid: "Informe um endereço de e-mail válido.",
  passwordRequired: "Informe a sua senha.",
  authUnavailable: "A autenticação com servidor ainda não está disponível nesta etapa do projeto.",
  socialUnavailable: (provider) => `A autenticação com ${provider} ainda não está disponível nesta etapa.`,
  linkUnavailable: (label) => `A seção de ${label.toLowerCase()} ainda não está disponível nesta etapa.`
};

function getFeedbackRegion(container) {
  let region = container.querySelector(".auth-feedback");
  if (!region) {
    region = document.createElement("p");
    region.className = "auth-feedback caption-text";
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

function setFieldValidationState(input, message) {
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
      input.setAttribute("aria-describedby", errorId);
    }

    errorEl.textContent = message || "";
    errorEl.hidden = !hasError;
  }
}

function validateEmailInput(emailInput) {
  if (!emailInput) {
    return true;
  }

  const value = emailInput.value.trim();

  if (!value) {
    setFieldValidationState(emailInput, FEEDBACK_MESSAGES.emailRequired);
    return false;
  }

  if (emailInput.validity && emailInput.validity.typeMismatch) {
    setFieldValidationState(emailInput, FEEDBACK_MESSAGES.emailInvalid);
    return false;
  }

  if (!EMAIL_PATTERN.test(value)) {
    setFieldValidationState(emailInput, FEEDBACK_MESSAGES.emailInvalid);
    return false;
  }

  setFieldValidationState(emailInput, "");
  return true;
}

function validatePasswordInput(passwordInput) {
  if (!passwordInput) {
    return true;
  }

  const value = passwordInput.value;

  if (!value || !value.trim()) {
    setFieldValidationState(passwordInput, FEEDBACK_MESSAGES.passwordRequired);
    return false;
  }

  setFieldValidationState(passwordInput, "");
  return true;
}

function updateToggleIcon(toggleButton, isVisible) {
  const iconName = isVisible ? "eye-off" : "eye";
  const currentIcon = toggleButton.querySelector("[data-lucide], svg");

  if (!currentIcon) {
    return;
  }

  const nextIcon = document.createElement("i");
  nextIcon.setAttribute("data-lucide", iconName);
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

function bindPasswordToggle(passwordInput, toggleButton) {
  if (!passwordInput || !toggleButton) {
    return;
  }

  toggleButton.addEventListener("click", () => {
    const shouldShow = passwordInput.type === "password";
    passwordInput.type = shouldShow ? "text" : "password";
    toggleButton.setAttribute("aria-pressed", String(shouldShow));
    toggleButton.setAttribute("aria-label", shouldShow ? "Ocultar senha" : "Mostrar senha");
    toggleButton.classList.toggle("is-active", shouldShow);
    updateToggleIcon(toggleButton, shouldShow);
    passwordInput.focus();
  });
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
    submitButton.classList.toggle("is-submitting", isSubmitting);
  }
}

function bindFormSubmission(form, emailInput, passwordInput, feedbackRegion) {
  if (!form) {
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  let isProcessing = false;

  if (emailInput) {
    emailInput.addEventListener("input", () => {
      if (emailInput.getAttribute("aria-invalid") === "true") {
        validateEmailInput(emailInput);
      }
      showStatusMessage(feedbackRegion, "");
    });

    emailInput.addEventListener("blur", () => {
      if (emailInput.value.trim()) {
        validateEmailInput(emailInput);
      }
    });
  }

  if (passwordInput) {
    passwordInput.addEventListener("input", () => {
      if (passwordInput.getAttribute("aria-invalid") === "true") {
        validatePasswordInput(passwordInput);
      }
      showStatusMessage(feedbackRegion, "");
    });

    passwordInput.addEventListener("blur", () => {
      if (passwordInput.value) {
        validatePasswordInput(passwordInput);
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
      const isEmailValid = validateEmailInput(emailInput);
      const isPasswordValid = validatePasswordInput(passwordInput);

      if (!isEmailValid || !isPasswordValid) {
        const firstInvalid = !isEmailValid ? emailInput : passwordInput;
        if (firstInvalid && typeof firstInvalid.focus === "function") {
          firstInvalid.focus();
        }
        showStatusMessage(feedbackRegion, "", "is-error");
        return;
      }

      showStatusMessage(feedbackRegion, FEEDBACK_MESSAGES.authUnavailable, "is-info");
    } finally {
      isProcessing = false;
      setSubmittingState(form, submitButton, false);
    }
  });
}

function bindSocialButtons(authContent, feedbackRegion) {
  const socialButtons = authContent ? authContent.querySelectorAll(".btn-social") : [];

  socialButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const labelEl = button.querySelector("span:not(.sr-only)") || button;
      const providerName = (labelEl.textContent || "provedor").trim();
      showStatusMessage(feedbackRegion, FEEDBACK_MESSAGES.socialUnavailable(providerName), "is-info");
    });
  });
}

function bindAuxiliaryLinks(authSection, feedbackRegion) {
  if (!authSection) {
    return;
  }

  const auxiliarySelectors = [
    ".forgot-password-link",
    ".signup-link",
    ".footer-links a"
  ];

  const links = authSection.querySelectorAll(auxiliarySelectors.join(", "));

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || href.trim() === "#") {
        event.preventDefault();
      }
      const linkText = (link.textContent || "recurso").trim();
      showStatusMessage(feedbackRegion, FEEDBACK_MESSAGES.linkUnavailable(linkText), "is-info");
    });
  });
}

function initLoginPage() {
  const authSection = document.querySelector(".auth-section");
  const authContent = authSection ? authSection.querySelector(".auth-content") : document.querySelector(".auth-content");
  const form = authContent ? authContent.querySelector(".auth-form") : document.querySelector(".auth-form");
  const emailInput = form ? form.querySelector("#email") : document.querySelector("#email");
  const passwordInput = form ? form.querySelector("#password") : document.querySelector("#password");
  const passwordToggle = form ? form.querySelector(".password-toggle") : document.querySelector(".password-toggle");

  if (!authContent) {
    return;
  }

  const feedbackRegion = getFeedbackRegion(authContent);
  showStatusMessage(feedbackRegion, "");

  if (emailInput) {
    emailInput.setAttribute("aria-invalid", "false");
  }

  if (passwordInput) {
    passwordInput.setAttribute("aria-invalid", "false");
  }

  bindPasswordToggle(passwordInput, passwordToggle);
  bindFormSubmission(form, emailInput, passwordInput, feedbackRegion);
  bindSocialButtons(authContent, feedbackRegion);
  bindAuxiliaryLinks(authSection || document, feedbackRegion);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLoginPage, { once: true });
} else {
  initLoginPage();
}