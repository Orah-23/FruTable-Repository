/*
  Author: F.O. Kgatlhanye
  Date: 2026/11/30
  Description: Admin panel for FruTable website
*/

(function () {
    const { useState, useEffect } = React;
    const html = htm.bind(React.createElement);
    const fmt = (n) => {
        const [a, b] = Number(n).toFixed(2).split(".");
        return [a.replace(/\B(?=(\d{3})+(?!\d))/g, " "), b];
    };
    const R = (n) => "R" + fmt(n).join(".");
    const dt = (d) =>
        d
            ? new Date(d).toLocaleString("en-ZA", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
              })
            : "";
    const wd = (s) =>
        new Date(s + "T00:00:00").toLocaleDateString("en-ZA", {
            weekday: "short",
        });
    const ST = {
        pending: "Placed",
        packing: "Packing",
        out_for_delivery: "Out for delivery",
        delivered: "Delivered",
        cancelled: "Cancelled",
    };
    const cls = (s) =>
        s === "delivered" ? "ok" : s === "cancelled" ? "bad" : "wait";

    function useLoad(api, url) {
        const [d, setD] = useState(null);
        const [e, setE] = useState("");
        const load = () =>
            api(url)
                .then((x) => {
                    setD(x);
                    setE("");
                })
                .catch((x) => setE(x.message));
        useEffect(() => {
            setD(null);
            load();
        }, [url]);
        return [d, load, e];
    }

    function Overview({ api }) {
        const [d, , err] = useLoad(api, "/api/admin/stats");
        if (err) return html`<p class="bad">${err}</p>`;
        if (!d) return html`<p>Loading…</p>`;
        const best = Math.max(1, ...d.daily.map((x) => x.revenue));
        return html`<div>
            <div class="kpis">
                <div class="kpi">
                    <span>Revenue, last 7 days</span><b>${R(d.revenue)}</b>
                </div>
                <div class="kpi"><span>Orders today</span><b>${d.ordersToday}</b></div>
                <div class="kpi">
                    <span>Customers</span><b>${d.customers}</b
                    ><small class="mute">${d.newCustomers} new this week</small>
                </div>
                <div class="kpi">
                    <span>Orders still to deliver</span><b>${d.openOrders}</b>
                </div>
                <div class="kpi"><span>Customers with a cart</span><b>${d.openCarts}</b></div>
            </div>
            <div class="two">
                <div class="kpi">
                    <b>Daily sales</b>
                    <div class="chart">
                        ${d.daily.map(
                            (x) => html`<div
                                key=${x.date}
                                title=${R(x.revenue) + " · " + x.orders + " orders"}
                                style=${{ height: (x.revenue / best) * 100 + "%" }}
                            >
                                <i>${wd(x.date)}</i>
                            </div>`
                        )}
                    </div>
                </div>
                <div class="kpi tw">
                    <b>Recent orders</b>
                    <table>
                        <thead>
                            <tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            ${d.recent.length === 0 &&
                            html`<tr><td colspan="4">No orders yet.</td></tr>`}
                            ${d.recent.map(
                                (o) => html`<tr key=${o.id}>
                                    <td>#${o.id}</td>
                                    <td>${o.customer}</td>
                                    <td>${R(o.total)}</td>
                                    <td class=${cls(o.status)}>${ST[o.status]}</td>
                                </tr>`
                            )}
                        </tbody>
                    </table>
                </div>
                <div class="kpi">
                    <b>Top sellers</b>
                    ${d.top.length === 0 && html`<p class="mute">No sales yet.</p>`}
                    ${d.top.map(
                        (t) => html`<div class="oi" key=${t.name}>
                            <span style=${{ flex: 1 }}>${t.name}</span><b>${t.units} sold</b>
                        </div>`
                    )}
                </div>
                <div class="kpi">
                    <b>Low stock (10 or fewer)</b>
                    ${d.low.length === 0 && html`<p class="mute">All products are well stocked.</p>`}
                    ${d.low.map(
                        (t) => html`<div class="oi" key=${t.id}>
                            <span style=${{ flex: 1 }}>${t.name}</span
                            ><b class=${t.stock === 0 ? "bad" : "wait"}>${t.stock} left</b>
                        </div>`
                    )}
                </div>
            </div>
        </div>`;
    }

    function Products({ api, cats, onChanged }) {
        const [rows, load, err] = useLoad(api, "/api/admin/products");
        const [q, setQ] = useState("");
        const [form, setForm] = useState(null);
        const [msg, setMsg] = useState("");
        const blank = {
            name: "",
            categoryId: cats[0] ? cats[0].id : 1,
            unit: "",
            price: "",
            salePercent: 0,
            stock: 0,
            imageUrl: "",
            isActive: true,
        };
        const set = (k) => (e) =>
            setForm({
                ...form,
                [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
            });
        const save = async () => {
            try {
                if (form.id) await api("/api/admin/products/" + form.id, "PUT", form);
                else await api("/api/admin/products", "POST", form);
                setForm(null);
                setMsg("");
                await load();
                onChanged();
            } catch (e) {
                setMsg(e.message);
            }
        };
        const toggle = async (p) => {
            try {
                await api("/api/admin/products/" + p.id, "PUT", { ...p, isActive: !p.isActive });
                setMsg("");
                await load();
                onChanged();
            } catch (e) {
                setMsg(e.message);
            }
        };
        if (err) return html`<p class="bad">${err}</p>`;
        if (!rows) return html`<p>Loading…</p>`;
        const term = q.trim().toLowerCase();
        const list = rows.filter((p) => p.name.toLowerCase().includes(term));
        return html`<div>
            <div class="sh">
                <h2>Products (${rows.length})</h2><span class="sp"></span>
                <input class="fi" style=${{ maxWidth: 220 }} placeholder="Search products" value=${q} onChange=${(e) => setQ(e.target.value)} />
                <button class="btn" onClick=${() => { setMsg(""); setForm(blank); }}>Add product</button>
            </div>
            ${msg && !form && html`<p class="bad">${msg}</p>`}
            <div class="kpi tw">
                <table>
                    <thead>
                        <tr><th>Name</th><th>Category</th><th>Unit</th><th>Price</th><th>Sale</th><th>Stock</th><th>Status</th><th></th></tr>
                    </thead>
                    <tbody>
                        ${list.map(
                            (p) => html`<tr key=${p.id}>
                                <td>${p.name}</td><td>${p.category}</td><td>${p.unit}</td>
                                <td>${R(p.price)}</td><td>${p.salePercent ? p.salePercent + "%" : "–"}</td>
                                <td class=${p.stock <= 10 ? "wait" : ""}>${p.stock}</td>
                                <td class=${p.isActive ? "ok" : "bad"}>${p.isActive ? "Visible" : "Hidden"}</td>
                                <td>
                                    <button class="chip" onClick=${() => { setMsg(""); setForm({ ...p, imageUrl: p.imageUrl || "" }); }}>Edit</button>
                                    <button class="chip" onClick=${() => toggle(p)}>${p.isActive ? "Hide" : "Show"}</button>
                                </td>
                            </tr>`
                        )}
                    </tbody>
                </table>
            </div>
            ${form && html`<div class="modal" onClick=${() => setForm(null)}>
                <div class="box wide" role="dialog" aria-label="Product" onClick=${(e) => e.stopPropagation()}>
                    <h2>${form.id ? "Edit product" : "Add product"}</h2>
                    <div class="frm">
                        <label class="full">Name<input class="fi" value=${form.name} onChange=${set("name")} /></label>
                        <label>Category
                            <select class="fi" value=${form.categoryId} onChange=${set("categoryId")}>
                                ${cats.map((c) => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}
                            </select>
                        </label>
                        <label>Unit (for example 1 kg)<input class="fi" value=${form.unit} onChange=${set("unit")} /></label>
                        <label>Price (R)<input class="fi" type="number" min="0" step="0.01" value=${form.price} onChange=${set("price")} /></label>
                        <label>Sale (% off, 0 to 90)<input class="fi" type="number" min="0" max="90" step="1" value=${form.salePercent} onChange=${set("salePercent")} /></label>
                        <label>Stock<input class="fi" type="number" min="0" step="1" value=${form.stock} onChange=${set("stock")} /></label>
                        <label>Visible in shop
                            <span><input type="checkbox" checked=${form.isActive} onChange=${set("isActive")} /> Yes</span>
                        </label>
                        <label class="full">Image link (for example /img/apples.jpg)<input class="fi" value=${form.imageUrl} onChange=${set("imageUrl")} /></label>
                    </div>
                    ${msg && html`<p class="bad" style=${{ margin: 0 }}>${msg}</p>`}
                    <button class="btn" onClick=${save}>Save</button>
                    <button class="chip" onClick=${() => setForm(null)}>Cancel</button>
                </div>
            </div>`}
        </div>`;
    }

    function Orders({ api }) {
        const [f, setF] = useState("");
        const [rows, load, err] = useLoad(api, "/api/admin/orders" + (f ? "?status=" + f : ""));
        const [msg, setMsg] = useState("");
        const setStatus = async (o, status) => {
            try {
                await api("/api/admin/orders/" + o.id + "/status", "PUT", { status });
                setMsg("");
            } catch (e) {
                setMsg(e.message);
            }
            load();
        };
        return html`<div>
            <div class="sh">
                <h2>Orders</h2><span class="sp"></span>
                <select aria-label="Filter by status" value=${f} onChange=${(e) => setF(e.target.value)}>
                    <option value="">All orders</option>
                    ${Object.keys(ST).map((k) => html`<option key=${k} value=${k}>${ST[k]}</option>`)}
                </select>
            </div>
            ${(err || msg) && html`<p class="bad">${err || msg}</p>`}
            ${!rows && !err && html`<p>Loading…</p>`}
            ${rows && rows.length === 0 && html`<p>No orders found.</p>`}
            ${(rows || []).map(
                (o) => html`<div class="ord" key=${o.id}>
                    <div class="ordh">
                        <b>Order #${o.id}</b><span class="mute">${dt(o.createdAt)}</span><b>${R(o.total)}</b>
                    </div>
                    <div class="mute">${o.customer} · ${o.email} · ${o.suburb}</div>
                    ${o.items.map(
                        (i) => html`<div class="oi" key=${i.name}>
                            <span style=${{ flex: 1 }}>${i.name} × ${i.qty}</span><span>${R(i.price * i.qty)}</span>
                        </div>`
                    )}
                    <div class="sh" style=${{ margin: "8px 0 0" }}>
                        <span class=${cls(o.status)}>${ST[o.status]}${o.deliveredAt ? " · " + dt(o.deliveredAt) : ""}</span>
                        <span class="sp"></span>
                        <select aria-label="Change status" value=${o.status} onChange=${(e) => setStatus(o, e.target.value)}>
                            ${Object.keys(ST).map((k) => html`<option key=${k} value=${k}>${ST[k]}</option>`)}
                        </select>
                    </div>
                </div>`
            )}
        </div>`;
    }

    function Users({ api, me }) {
        const [rows, load, err] = useLoad(api, "/api/admin/users");
        const [msg, setMsg] = useState("");
        const upd = async (u, patch) => {
            try {
                await api("/api/admin/users/" + u.id, "PUT", patch);
                setMsg("");
            } catch (e) {
                setMsg(e.message);
            }
            load();
        };
        if (err) return html`<p class="bad">${err}</p>`;
        if (!rows) return html`<p>Loading…</p>`;
        return html`<div>
            <div class="sh"><h2>Users (${rows.length})</h2></div>
            ${msg && html`<p class="bad">${msg}</p>`}
            <div class="kpi tw">
                <table>
                    <thead>
                        <tr><th>Name</th><th>Email</th><th>Orders</th><th>Spent</th><th>Joined</th><th>Role</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        ${rows.map((u) => {
                            const self = u.id === me.id;
                            return html`<tr key=${u.id}>
                                <td>${u.firstName} ${u.lastName}${self ? " (you)" : ""}</td>
                                <td>${u.email}</td><td>${u.orders}</td><td>${R(u.spent)}</td>
                                <td>${dt(u.createdAt)}</td>
                                <td>
                                    <select aria-label="Role" disabled=${self} value=${u.role} onChange=${(e) => upd(u, { role: e.target.value })}>
                                        <option value="customer">Customer</option>
                                        <option value="admin">Admin</option>
                                    </select>
                                </td>
                                <td>
                                    <button class="chip" disabled=${self} onClick=${() => upd(u, { isActive: !u.isActive })}>
                                        ${u.isActive ? "Active · Disable" : "Disabled · Enable"}
                                    </button>
                                </td>
                            </tr>`;
                        })}
                    </tbody>
                </table>
            </div>
        </div>`;
    }

    function Settings({ api, onChanged }) {
        const [d, , err] = useLoad(api, "/api/config");
        const [f, setF] = useState(null);
        const [msg, setMsg] = useState("");
        useEffect(() => {
            if (d)
                setF({
                    deliveryFee: String(d.deliveryFee),
                    freeDeliveryMin: String(d.freeDeliveryMin),
                });
        }, [d]);
        const save = async () => {
            try {
                await api("/api/admin/settings", "PUT", f);
                setMsg("Saved.");
                onChanged();
            } catch (e) {
                setMsg(e.message);
            }
        };
        if (err) return html`<p class="bad">${err}</p>`;
        if (!f) return html`<p>Loading…</p>`;
        return html`<div class="kpi" style=${{ maxWidth: 420 }}>
            <h2 style=${{ marginBottom: 10 }}>Delivery settings</h2>
            <div class="frm">
                <label>Delivery fee (R)<input class="fi" type="number" min="0" step="0.01" value=${f.deliveryFee} onChange=${(e) => setF({ ...f, deliveryFee: e.target.value })} /></label>
                <label>Free delivery from (R)<input class="fi" type="number" min="0" step="0.01" value=${f.freeDeliveryMin} onChange=${(e) => setF({ ...f, freeDeliveryMin: e.target.value })} /></label>
            </div>
            ${msg && html`<p class=${msg === "Saved." ? "ok" : "bad"}>${msg}</p>`}
            <button class="btn" onClick=${save}>Save settings</button>
        </div>`;
    }

    function Admin({ api, me, cats, onClose, onChanged }) {
        const [tab, setTab] = useState("Dashboard");
        const tabs = ["Dashboard", "Products", "Orders", "Users", "Settings"];
        return html`<div class="adm" role="dialog" aria-label="Admin">
            <div class="adm-h">
                <div class="wrap">
                    <h2>Admin</h2>
                    ${tabs.map(
                        (t) => html`<button key=${t} class="chip" aria-pressed=${tab === t} onClick=${() => setTab(t)}>${t}</button>`
                    )}
                    <button class="chip" onClick=${onClose}>Close</button>
                </div>
            </div>
            <div class="wrap" style=${{ padding: "16px 14px 60px" }}>
                ${tab === "Dashboard" && html`<${Overview} api=${api} />`}
                ${tab === "Products" && html`<${Products} api=${api} cats=${cats} onChanged=${onChanged} />`}
                ${tab === "Orders" && html`<${Orders} api=${api} />`}
                ${tab === "Users" && html`<${Users} api=${api} me=${me} />`}
                ${tab === "Settings" && html`<${Settings} api=${api} onChanged=${onChanged} />`}
            </div>
        </div>`;
    }

    window.FrutableAdmin = Admin;
})();
