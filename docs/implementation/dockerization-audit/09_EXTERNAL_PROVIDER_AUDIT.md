# External provider audit

Provider configuration is injected from backend `.env`; presence was checked without disclosing values. No live provider calls were made. Google Routes/Maps, Razorpay, Cloudinary, Fast2SMS, email/Resend, push and OAuth are configured in source, but Docker integration/callbacks are not end-to-end verified. Dev mock adapters are present for some flows.

Confirmed security issue: email OTP utilities contain a hard-coded Resend API credential fallback and static SMTP credential material. Treat credentials as exposed: revoke/rotate with provider, remove from repository history where appropriate under the repository owner's process, and use environment/secret injection. This audit did not print credential values in report or make provider requests. Production overlay inherits local `backend/.env`; production secret separation is incomplete.
