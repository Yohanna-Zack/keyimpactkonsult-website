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
                placeholder.textContent = "The contact form could not be loaded. Please email keyimpactkonsult@gmail.com.";
            });
    });

    function initializeContactForm(placeholder, formIndex) {
        const form = placeholder.querySelector(".contact-form");

        if (!form) {
            console.error("The contact form component does not contain a .contact-form element.");
            placeholder.textContent = "The contact form is unavailable. Please email keyimpactkonsult@gmail.com.";
            return;
        }

        form.id = "contactForm-" + (formIndex + 1);
        form.dataset.endpoint = placeholder.dataset.endpoint || "";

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

        const submitButton = form.querySelector('button[type="submit"]');
        const status = form.querySelector(".form-status");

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

        function showStatus(message, state, includeEmailLink) {
            if (!status) {
                return;
            }

            status.dataset.state = state;
            status.classList.add("visible");
            status.textContent = message;

            if (includeEmailLink) {
                status.append(" ");
                const emailLink = document.createElement("a");
                emailLink.href = "mailto:keyimpactkonsult@gmail.com";
                emailLink.textContent = "Email us instead.";
                status.append(emailLink);
            }
        }

        fields.forEach(function (field) {
            field.addEventListener("input", function () {
                validateField(field);
            });

            field.addEventListener("blur", function () {
                if (field.value.trim() || field.required) {
                    validateField(field);
                }
            });
        });

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            if (form.dataset.submitting === "true") {
                return;
            }

            const isValid = fields.reduce(function (valid, field) {
                return validateField(field) && valid;
            }, true);

            if (!isValid) {
                const firstInvalidField = fields.find(function (field) {
                    return field.getAttribute("aria-invalid") === "true";
                });
                if (firstInvalidField) {
                    firstInvalidField.focus();
                }
                return;
            }

            if (form.elements.namedItem("bot-field").value.trim()) {
                showStatus("We could not submit your message. Please try again.", "error", true);
                return;
            }

            if (!form.dataset.endpoint) {
                showStatus("This form is not connected to a submission service yet.", "error", true);
                return;
            }

            form.dataset.submitting = "true";
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Sending…";
            }
            if (status) {
                status.classList.remove("visible");
                status.textContent = "";
            }

            fetch(form.dataset.endpoint, {
                method: "POST",
                body: new FormData(form),
                headers: { Accept: "application/json" }
            })
                .then(function (response) {
                    if (!response.ok) {
                        throw new Error("Contact form submission failed with status " + response.status);
                    }

                    showStatus("Thank you for your message. We will get back to you soon.", "success", false);
                    form.reset();
                    fields.forEach(function (field) {
                        setFieldError(field, "");
                    });
                })
                .catch(function (error) {
                    console.error("Contact form submission failed.", error);
                    showStatus("We could not send your message. Please try again.", "error", true);
                })
                .finally(function () {
                    form.dataset.submitting = "false";
                    if (submitButton) {
                        submitButton.disabled = false;
                        submitButton.textContent = "Send Message";
                    }
                });
        });
    }
});
