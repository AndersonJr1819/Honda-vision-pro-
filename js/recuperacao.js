const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SUBMISSION_DELAY_MS = 600;

const MESSAGES = {
  emailRequired: "Informe o seu endereço de e-mail cadastrado.",
  emailInvalid: "Informe um endereço de e-mail válido.",
  submitDefault: "Enviar instruções",
  submitLoading: "Enviando instruções..."
};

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

function setEmailValidationState(emailInput, message) {
  if (!emailInput) {
    return;
  }

  const field = emailInput.closest(".form-field");
  const hasError = Boolean(message);

  emailInput.setAttribute("aria-invalid", hasError ? "true" : "false");
  emailInput.classList.toggle("is-invalid", hasError);

  if (!field) {
    return;
  }

  field.classList.toggle("has-error", hasError);
  const errorEl = getFieldErrorElement(field);
  const errorId = emailInput.id ? `${emailInput.id}-error` : "";

  if (errorId) {
    errorEl.id = errorId;
    if (hasError) {
      emailInput.setAttribute("aria-describedby", errorId);
    } else if (emailInput.getAttribute("aria-describedby") === errorId) {
      emailInput.removeAttribute("aria-describedby");
    }
  }

  errorEl.textContent = message || "";
  errorEl.hidden = !hasError;
}

function validateEmailAddress(emailInput) {
  if (!emailInput) {
    return false;
  }

  const trimmedValue = emailInput.value.trim();

  if (trimmedValue !== emailInput.value) {
    emailInput.value = trimmedValue;
  }

  if (!trimmedValue) {
    setEmailValidationState(emailInput, MESSAGES.emailRequired);
    return false;
  }

  if (emailInput.validity && emailInput.validity.typeMismatch) {
    setEmailValidationState(emailInput, MESSAGES.emailInvalid);
    return false;
  }

  if (!EMAIL_PATTERN.test(trimmedValue)) {
    setEmailValidationState(emailInput, MESSAGES.emailInvalid);
    return false;
  }

  setEmailValidationState(emailInput, "");
  return true;
}

function setSubmitButtonLoading(submitButton, isLoading) {
  if (!submitButton) {
    return;
  }

  submitButton.disabled = isLoading;
  submitButton.setAttribute("aria-disabled", String(isLoading));
  submitButton.classList.toggle("is-loading", isLoading);

  const labelEl = submitButton.querySelector(".btn-label");
  if (labelEl) {
    labelEl.textContent = isLoading ? MESSAGES.submitLoading : MESSAGES.submitDefault;
  } else {
    submitButton.textContent = isLoading ? MESSAGES.submitLoading : MESSAGES.submitDefault;
  }
}

function focusConfirmationTarget(confirmationSection) {
  if (!confirmationSection) {
    return;
  }

  const heading = confirmationSection.querySelector("h1, h2, h3");
  if (heading) {
    if (!heading.hasAttribute("tabindex")) {
      heading.setAttribute("tabindex", "-1");
    }
    heading.focus({ preventScroll: true });
    return;
  }

  const link = confirmationSection.querySelector("a[href]");
  if (link) {
    link.focus({ preventScroll: true });
  }
}

function showConfirmationState(requestState, confirmationSection, footer) {
  if (requestState) {
    requestState.hidden = true;
  }

  if (footer) {
    footer.hidden = true;
  }

  if (confirmationSection) {
    confirmationSection.hidden = false;
    focusConfirmationTarget(confirmationSection);
  }
}

function bindRecoveryForm(elements) {
  const {
    form,
    emailInput,
    submitButton,
    requestState,
    confirmationSection,
    footer
  } = elements;

  let isSubmitting = false;

  emailInput.addEventListener("input", () => {
    if (emailInput.getAttribute("aria-invalid") === "true") {
      validateEmailAddress(emailInput);
    }
  });

  emailInput.addEventListener("blur", () => {
    if (emailInput.value.trim() || emailInput.getAttribute("aria-invalid") === "true") {
      validateEmailAddress(emailInput);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const isValid = validateEmailAddress(emailInput);
    if (!isValid) {
      emailInput.focus();
      return;
    }

    isSubmitting = true;
    form.setAttribute("aria-busy", "true");
    setSubmitButtonLoading(submitButton, true);

    window.setTimeout(() => {
      try {
        showConfirmationState(requestState, confirmationSection, footer);
      } finally {
        isSubmitting = false;
        form.setAttribute("aria-busy", "false");
        setSubmitButtonLoading(submitButton, false);
      }
    }, SUBMISSION_DELAY_MS);
  });
}

function initRecoveryPage() {
  try {
    const recoverySection = document.querySelector(".recovery-section") || document;
    const form = recoverySection.querySelector(".recovery-form");
    const emailInput = form ? form.querySelector("#recovery-email") : document.getElementById("recovery-email");
    const submitButton = form ? form.querySelector('button[type="submit"]') : null;
    const requestState = recoverySection.querySelector('[data-recovery-state="request"]');
    const confirmationSection = recoverySection.querySelector('[data-recovery-state="confirmation"]');
    const footer = recoverySection.querySelector(".recovery-footer");

    if (!form || !emailInput) {
      return;
    }

    emailInput.setAttribute("aria-invalid", "false");
    setSubmitButtonLoading(submitButton, false);

    bindRecoveryForm({
      form,
      emailInput,
      submitButton,
      requestState,
      confirmationSection,
      footer
    });
  } catch (_) {
    return;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initRecoveryPage, { once: true });
} else {
  initRecoveryPage();
}