document.addEventListener("DOMContentLoaded", function () {
    const formPlaceholders = document.querySelectorAll("[data-contact-form]");

    formPlaceholders.forEach(function (placeholder, placeholderIndex) {
        const componentPath = placeholder.dataset.contactForm || "components/contact-form.html";

        fetch(componentPath)
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("Contact form component request failed with status " + response.status);
                }

                return response.text();
            })
            .then(function (markup) {
                placeholder.innerHTML = markup;
                initializeContactForm(placeholder, placeholderIndex);
            })
            .catch(function (error) {
                console.error("Unable to load the contact form component.", error);
                placeholder.textContent = "The contact form could not be loaded. Please try again later.";
                if (error instanceof TypeError) {
                    placeholder.append(" ");
                    const emailLink = document.createElement("a");
                    emailLink.href = "mailto:keyimpactkonsult@gmail.com";
                    emailLink.textContent = "Email us instead.";
                    placeholder.append(emailLink);
                }
            });
    });

    function initializeContactForm(placeholder, formIndex) {
        const form = placeholder.querySelector(".contact-form");

        if (!form) {
            console.error("The contact form component does not contain a .contact-form element.");
            placeholder.textContent = "The contact form is unavailable. Please try again later.";
            return;
        }

        form.id = "contactForm-" + (formIndex + 1);

        const fields = Array.from(form.querySelectorAll("[data-field]"));
        const errors = Array.from(form.querySelectorAll("[data-error-for]"));
        const errorByName = new Map();

        fields.forEach(function (field) {
            const name = field.dataset.field;
            const id = form.id + "-" + name;
            const error = form.querySelector('[data-error-for="' + name + '"]');

            field.id = id;
            field.setAttribute("aria-describedby", id + "-error");
            field.setAttribute("aria-invalid", "false");

            const label = form.querySelector('[data-label-for="' + name + '"]');
            if (label) {
                label.htmlFor = id;
            }

            if (error) {
                error.id = id + "-error";
                errorByName.set(name, error);
            }
        });

        errors.forEach(function (error) {
            error.setAttribute("aria-live", "polite");
        });

        function setFieldError(field, message) {
            const error = errorByName.get(field.dataset.field);

            field.setAttribute("aria-invalid", String(Boolean(message)));
            if (error) {
                error.textContent = message;
            }
        }

        function validateField(field) {
            const value = field.value.trim();
            let message = "";

            if (field.required && !value) {
                message = "Please enter your " + field.labels[0].textContent.replace("*", "").trim().toLowerCase() + ".";
            } else if (field.dataset.field === "email" && value && !field.validity.valid) {
                message = "Please enter a valid email address.";
            } else if (field.dataset.field === "phone" && value) {
                const phoneDigits = value.replace(/\D/g, "").length;

                if (!/^\+?[0-9().\-\s]{6,29}$/.test(value) || phoneDigits < 7 || phoneDigits > 15) {
                    message = "Please enter a valid phone number.";
                }
            }

            setFieldError(field, message);
            return !message;
        }

        fields.forEach(function (field) {
            field.addEventListener("input", function () {
                validateField(field);
            });

            field.addEventListener("invalid", function () {
                validateField(field);
            });

            field.addEventListener("blur", function () {
                if (field.value.trim() || field.required) {
                    validateField(field);
                }
            });
        });

        const submitButton = form.querySelector('button[type="submit"]');
        const status = form.querySelector(".form-status");
        const originalButtonText = submitButton ? submitButton.textContent : "";
        let isSubmitting = false;

        function showStatus(message, state, includeEmailLink) {
            if (!status) {
                return;
            }

            status.textContent = message;
            status.dataset.state = state;
            status.classList.add("visible");

            if (includeEmailLink) {
                status.append(" ");
                const emailLink = document.createElement("a");
                emailLink.href = "mailto:keyimpactkonsult@gmail.com";
                emailLink.textContent = "Email us instead.";
                status.append(emailLink);
            }
        }

        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            if (isSubmitting) {
                return;
            }

            const isValid = fields.map(validateField).every(Boolean);
            if (!isValid) {
                form.reportValidity();
                return;
            }

            isSubmitting = true;
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Sending...";
            }
            if (status) {
                showStatus("Sending your message…", "loading", false);
            }

            try {
                const response = await fetch(form.action, {
                    method: "POST",
                    body: new FormData(form),
                    headers: { Accept: "application/json" }
                });
                const result = await response.json();

                if (!response.ok || !result || result.success !== true) {
                    throw new Error("The contact form service rejected the submission.");
                }

                form.reset();
                fields.forEach(function (field) {
                    setFieldError(field, "");
                });
                showStatus("Thank you. Your message has been sent successfully.", "success");
            } catch (error) {
                const networkError = error instanceof TypeError;
                showStatus(
                    networkError
                        ? "We couldn't connect to send your message. Please try again."
                        : "We couldn't send your message. Please try again.",
                    "error",
                    networkError
                );
            } finally {
                isSubmitting = false;
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = originalButtonText;
                }
            }
        });
    }
});
