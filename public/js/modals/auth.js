/*
   Author: F.O. Kgatlhanye
   Date: 2026/11/30
   Description: Functionality for auth modal
*/

(function () {
    const { useState } = React;
    const html = htm.bind(React.createElement);

    function Auth({ mode: m0, onSubmit, onClose }) {
        const [mode, setMode] = useState(m0);
        const [f, setF] = useState({
            firstName: "",
            lastName: "",
            email: "",
            password: "",
        });
        const [e, setE] = useState("");
        const [busy, setBusy] = useState(false);
        const go = async () => {
            setBusy(true);
            try {
                const r = await onSubmit(mode, f);
                if (r) setE(r);
            } catch (err) {
                setE(err.message || "Something went wrong. Please try again.");
            } finally {
                setBusy(false);
            }
        };
        const set = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
        const reg = mode === "register";

        return html`<div class="modal" onClick=${onClose}>
            <div
                class="box"
                role="dialog"
                aria-label="Account"
                onClick=${(ev) => ev.stopPropagation()}
            >
                <h2>${reg ? "Create account" : "Sign in"}</h2>
                ${reg &&
                html`<div
                    style=${{
                        display: "grid",
                        gap: 10,
                        gridTemplateColumns: "1fr 1fr",
                    }}
                >
                    <input
                        class="fi"
                        placeholder="First name"
                        autocomplete="given-name"
                        value=${f.firstName}
                        onChange=${set("firstName")}
                    />
                    <input
                        class="fi"
                        placeholder="Last name"
                        autocomplete="family-name"
                        value=${f.lastName}
                        onChange=${set("lastName")}
                    />
                </div>`}
                <input
                    class="fi"
                    type="email"
                    placeholder="Email"
                    autocomplete="email"
                    value=${f.email}
                    onChange=${set("email")}
                />
                <input
                    class="fi"
                    type="password"
                    placeholder="Password (8+ characters)"
                    autocomplete=${reg ? "new-password" : "current-password"}
                    value=${f.password}
                    onChange=${set("password")}
                />
                ${e && html`<p class="wait" style=${{ margin: 0 }}>${e}</p>`}
                <button class="btn" disabled=${busy} onClick=${go}>
                    ${busy
                        ? "Please wait…"
                        : reg
                        ? "Create account"
                        : "Sign in"}
                </button>
                <button
                    class="chip"
                    onClick=${() => {
                        setMode(reg ? "login" : "register");
                        setE("");
                    }}
                >
                    ${reg
                        ? "Sign in"
                        : "Create new account"}
                </button>
                <button class="chip" onClick=${onClose}>Cancel</button>
            </div>
        </div>`;
    }

    window.FrutableAuth = Auth;
})();
