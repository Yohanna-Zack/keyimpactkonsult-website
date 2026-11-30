const RECIPIENT = "keyimpactkonsult@gmail.com";
const RESEND_API_URL = "https://api.resend.com/emails";

module.exports = async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Method not allowed." });
    }

    let body = req.body;
    if (typeof body === "string") {
        try {
            body = JSON.parse(body);
        } catch (error) {
            return res.status(400).json({ error: "Please submit a valid form." });
        }
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return res.status(400).json({ error: "Please submit a valid form." });
    }

    if (typeof body["bot-field"] === "string" && body["bot-field"].trim()) {
        return res.status(400).json({ error: "We couldn't process this submission. Please try again." });
    }

    const fullName = readField(body, "fullName", 120);
    const email = readField(body, "email", 254);
    const phone = body.phone === undefined ? "" : readField(body, "phone", 30);
    const subject = readField(body, "subject", 160);
    const message = readField(body, "message", 5000);

    if (
        fullName === null ||
        email === null ||
        phone === null ||
        subject === null ||
        message === null ||
        !fullName ||
        !email ||
        !subject ||
        !message ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        (phone && (
            !/^\+?[0-9().\-\s]{6,29}$/.test(phone) ||
            phone.replace(/\D/g, "").length < 7 ||
            phone.replace(/\D/g, "").length > 15
        ))
    ) {
        return res.status(400).json({ error: "Please check the form fields and try again." });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.CONTACT_FROM_EMAIL;
    if (!apiKey || !from) {
        console.error("Contact form email is not configured. Set RESEND_API_KEY and CONTACT_FROM_EMAIL.");
        return res.status(500).json({
            error: "The contact form is temporarily unavailable. Please email keyimpactkonsult@gmail.com."
        });
    }

    const emailPayload = {
        from: from,
        to: [RECIPIENT],
        reply_to: email,
        subject: "Website contact: " + subject.replace(/[\r\n]+/g, " "),
        text: [
            "Name: " + fullName,
            "Email: " + email,
            "Phone: " + (phone || "Not provided"),
            "Subject: " + subject,
            "",
            "Message:",
            message
        ].join("\n")
    };

    try {
        const response = await fetch(RESEND_API_URL, {
            method: "POST",
            headers: {
                "Authorization": "Bearer " + apiKey,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(emailPayload)
        });

        if (!response.ok) {
            console.error("Resend email delivery failed with status " + response.status + ".");
            return res.status(502).json({
                error: "We couldn't send your message right now. Please try again or email keyimpactkonsult@gmail.com."
            });
        }

        return res.status(200).json({ success: true });
    } catch (error) {
        console.error("Contact form email request failed.", error);
        return res.status(502).json({
            error: "We couldn't send your message right now. Please try again or email keyimpactkonsult@gmail.com."
        });
    }
};

function readField(body, name, maxLength) {
    const value = body[name];
    if (typeof value !== "string" || value.length > maxLength) {
        return null;
    }
    return value.trim();
}
