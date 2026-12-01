/*
   Author: F.O. Kgatlhanye
   Date: 2026/11/30
   Description: Main functionality for FruTable website
*/

const { useState, useEffect, useRef } = React;
const html = htm.bind(React.createElement);
const Auth = window.FrutableAuth;
const Orders = window.FrutableOrders;
const fmt = (n) => {
    const [a, b] = n.toFixed(2).split(".");
    return [a.replace(/\B(?=(\d{3})+(?!\d))/g, " "), b];
};
const R = (n) => "R" + fmt(n).join(".");
const price = (p) => (p.s ? p.p * (1 - p.s / 100) : p.p);

/* Real fruit and vegetable photos in the background. They only move while the page is scrolled. */
const rnd = (i) => {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
};
function Bg({ imgs }) {
    const ref = useRef();
    const tiles = imgs
        .flatMap((u) => [u, u, u])
        .map((u, i) => ({
            u,
            i,
            side: i % 2 ? "right" : "left",
            off: rnd(i + 1) * 9 - 3,
            size: 70 + rnd(i) * 90,
        }));
    useEffect(() => {
        const els = [...ref.current.children];
        if (!els.length) return;
        const upd = () => {
            const y = scrollY,
                H = innerHeight + 360;
            els.forEach((e, i) => {
                const sp = 0.25 + rnd(i + 7) * 0.5,
                    base = rnd(i + 3) * H;
                const ty = ((((base - y * sp) % H) + H) % H) - 180;
                e.style.transform =
                    "translate3d(0," +
                    ty +
                    "px,0) rotate(" +
                    Math.sin(y * 0.004 + i) * 12 +
                    "deg)";
            });
        };
        addEventListener("scroll", upd, { passive: true });
        addEventListener("resize", upd);
        upd();
        return () => {
            removeEventListener("scroll", upd);
            removeEventListener("resize", upd);
        };
    }, [imgs.join("|")]);
    return html`<div class="bgl" aria-hidden="true" ref=${ref}>
        ${tiles.map(
            (t) =>
                html`<img
                    key=${t.i}
                    class="bgp"
                    src=${t.u}
                    alt=""
                    style=${{
                        [t.side]: t.off + "vw",
                        width: "min(" + t.size + "px,24vw)",
                    }}
                />`
        )}
    </div>`;
}
function useClock() {
    const calc = () => {
        const n = new Date(),
            e = new Date(n);
        e.setHours(24, 0, 0, 0);
        return Math.floor((e - n) / 1000);
    };
    const [x, setX] = useState(calc());
    useEffect(() => {
        const i = setInterval(() => setX(calc()), 1000);
        return () => clearInterval(i);
    }, []);
    const f = (v) => String(v).padStart(2, "0");
    return [f(Math.floor(x / 3600)), f(Math.floor((x % 3600) / 60)), f(x % 60)];
}
function Img({ p }) {
    const [bad, setBad] = useState(false);
    return p.img && !bad
        ? html`<img
              src=${p.img}
              alt=${p.n}
              loading="lazy"
              onError=${() => setBad(true)}
          />`
        : html`<div class="em">${p.n}</div>`;
}
function Prod({ p, add }) {
    const [a, b] = fmt(price(p));
    return html`<div class="pc">
        ${p.s && html`<span class="badge">−${p.s}%</span>`}
        <div class="pi"><${Img} p=${p} /></div>
        <div class="pn">${p.n}</div>
        <div class="pu">${p.u}</div>
        <div class="pr">R ${a}<sup>${b}</sup></div>
        ${p.s && html`<div class="was">${R(p.p)}</div>`}
        <div class="free">Free delivery over R350</div>
        <button class="add" onClick=${() => add(p.id)}>Add to cart</button>
    </div>`;
}
const Q = [
    ["Mon", 4200],
    ["Tue", 3800],
    ["Wed", 5100],
    ["Thu", 4700],
    ["Fri", 6900],
    ["Sat", 8200],
    ["Sun", 5600],
];
const ORD = [
    ["#1048", "Thando M.", "Soweto", 386.5, "Delivered"],
    ["#1049", "Aisha K.", "Durban", 212.9, "Packing"],
    ["#1050", "Pieter V.", "Stellenbosch", 544, "Packing"],
    ["#1051", "Lerato N.", "Sandton", 129.97, "Delivered"],
    ["#1052", "Sipho D.", "Umhlanga", 298.4, "Delivered"],
];

function App() {
    const [cart, setCart] = useState({}),
        [open, setOpen] = useState(false),
        [cat, setCat] = useState("All"),
        [done, setDone] = useState(false),
        [q, setQ] = useState(""),
        [sort, setSort] = useState(""),
        [orders, setOrders] = useState(null),
        [menu, setMenu] = useState(false);
    useEffect(() => {
        if (!menu) return;
        const c = () => setMenu(false);
        const t = setTimeout(() => document.addEventListener("click", c), 0);
        return () => {
            clearTimeout(t);
            document.removeEventListener("click", c);
        };
    }, [menu]);
    const [P, setP] = useState([]),
        [FAQ, setFAQ] = useState([]),
        [err, setErr] = useState(""),
        [suburb, setSuburb] = useState(""),
        [user, setUser] = useState(null),
        [auth, setAuth] = useState(null),
        [ready, setReady] = useState(false);
    const api = (u, m, b) =>
        fetch(u, {
            method: m || "GET",
            headers: { "Content-Type": "application/json" },
            body: b ? JSON.stringify(b) : undefined,
        }).then(async (r) => {
            const j = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(j.error || "Request failed");
            return j;
        });
    const toObj = (c) => Object.fromEntries(c.map((x) => [x.id, x.qty]));
    useEffect(() => {
        Promise.all([api("/api/products"), api("/api/faqs")])
            .then(([a, b]) => {
                setP(a);
                setFAQ(b);
            })
            .catch(() =>
                setErr(
                    "Could not load data from the database. Check that the API and MySQL are running."
                )
            );
        api("/api/me")
            .then((u) =>
                api("/api/cart").then((c) => {
                    setUser(u);
                    setCart(toObj(c));
                })
            )
            .catch(() => {})
            .finally(() => setReady(true));
    }, []);
    const toItems = () =>
        Object.entries(cart).map(([id, qty]) => ({ id: +id, qty }));
    useEffect(() => {
        if (!user || !ready) return;
        const t = setTimeout(
            () => api("/api/cart", "PUT", { items: toItems() }).catch(() => {}),
            400
        );
        return () => clearTimeout(t);
    }, [cart, user, ready]);
    const submit = async (mode, f) => {
        try {
            const u = await api("/api/" + mode, "POST", f);
            const c = toObj(await api("/api/cart"));
            setCart((g) => {
                const m = { ...c };
                for (const k in g) m[k] = Math.max(m[k] || 0, g[k]);
                return m;
            });
            setUser(u);
            setAuth(null);
            setErr("");
        } catch (e) {
            return e.message;
        }
    };
    const out = async () => {
        await api("/api/logout", "POST").catch(() => {});
        setUser(null);
        setCart({});
        setDone(false);
        setOrders(null);
    };
    const showOrders = async () => {
        setOpen(false);
        try {
            setOrders(await api("/api/orders"));
        } catch (e) {
            setErr(e.message);
        }
    };
    const place = async () => {
        try {
            await api("/api/cart", "PUT", { items: toItems() });
            await api("/api/orders", "POST", { suburb });
            setCart({});
            setErr("");
            setDone(true);
        } catch (e) {
            setErr(e.message);
        }
    };
    const [h, m, s] = useClock();
    const add = (id) => {
        setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
        setDone(false);
    };
    const chg = (id, d) =>
        setCart((c) => {
            const n = { ...c, [id]: (c[id] || 0) + d };
            if (n[id] <= 0) delete n[id];
            return n;
        });
    const ids = Object.keys(cart).map(Number);
    const count = ids.reduce((a, i) => a + cart[i], 0);
    const sub = ids.reduce((a, i) => {
        const p = P.find((x) => x.id === i);
        return p ? a + price(p) * cart[i] : a;
    }, 0);
    const ship = sub > 0 && sub < 350 ? 35 : 0;
    const term = q.trim().toLowerCase();
    const list = P.filter(
        (p) =>
            (cat === "All" || p.c === cat) && p.n.toLowerCase().includes(term)
    ).sort((a, b) =>
        sort === "low"
            ? price(a) - price(b)
            : sort === "high"
            ? price(b) - price(a)
            : 0
    );
    const sales = P.filter((p) => p.s);
    const best = Math.max(...Q.map((x) => x[1]));
    return html`<div>
        <${Bg} imgs=${P.filter((p) => p.img).map((p) => p.img)} />
        <div class="top">
            Free delivery on orders over R350 · Packed fresh every morning
        </div>
        <header>
            <div class="wrap hd">
                <a class="logo" href="#top">Frutable</a>
                <form
                    class="search"
                    onSubmit=${(e) => {
                        e.preventDefault();
                        location.hash = "shop";
                    }}
                >
                    <input
                        type="search"
                        placeholder="Search fruit and vegetables"
                        aria-label="Search products"
                        value=${q}
                        onChange=${(e) => setQ(e.target.value)}
                    /><button type="submit">Search</button>
                </form>
                ${user && html`<span class="hi">Hi, ${user.firstName}</span>`}
                <button
                    class="ib"
                    onClick=${() => setOpen(true)}
                    aria-label=${"Cart, " + count + " items"}
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <path
                            d="M3 9h18l-1.8 9.2a2 2 0 0 1-2 1.8H6.8a2 2 0 0 1-2-1.8L3 9z"
                        />
                        <path d="M8 9l3-5M16 9l-3-5" />
                        <path d="M9 13v4M12 13v4M15 13v4" /></svg
                    >${count > 0 && html`<span class="cnt">${count}</span>`}
                </button>
                ${user
                    ? html`<div class="mw">
                          <button
                              class="ib"
                              aria-label="Account menu"
                              aria-expanded=${menu}
                              onClick=${(e) => {
                                  e.stopPropagation();
                                  setMenu(!menu);
                              }}
                          >
                              <svg
                                  viewBox="0 0 24 24"
                                  fill="currentColor"
                                  aria-hidden="true"
                              >
                                  <circle cx="12" cy="5" r="2" />
                                  <circle cx="12" cy="12" r="2" />
                                  <circle cx="12" cy="19" r="2" />
                              </svg>
                          </button>
                          ${menu &&
                          html`<div class="dd">
                              <button
                                  onClick=${() => {
                                      setMenu(false);
                                      showOrders();
                                  }}
                              >
                                  My orders</button
                              ><button
                                  onClick=${() => {
                                      setMenu(false);
                                      out();
                                  }}
                              >
                                  Sign out
                              </button>
                          </div>`}
                      </div>`
                    : html`<button class="hb" onClick=${() => setAuth("login")}>
                          Sign in
                      </button>`}
            </div>
            <nav class="cats">
                <div class="wrap">
                    <a href="#shop" onClick=${() => setCat("Fruit")}>Fruit</a
                    ><a href="#shop" onClick=${() => setCat("Vegetables")}
                        >Vegetables</a
                    ><a href="#deals">Exclusive sales</a><a href="#faq">FAQ</a
                    ><a href="#dashboard">Dashboard</a
                    ><a href="#about">About</a>
                </div>
            </nav>
        </header>
        ${open &&
        html`<aside class="drawer" aria-label="Cart">
            <div class="sh">
                <h2>Your cart</h2>
                <span class="sp"></span
                ><button class="chip" onClick=${() => setOpen(false)}>
                    Close
                </button>
            </div>
            <div style=${{ flex: 1, overflow: "auto" }}>
                ${ids.length === 0 &&
                html`<p>
                    Your cart is empty. Add fruit or vegetables from the shop.
                </p>`}
                ${ids.map((i) => {
                    const p = P.find((x) => x.id === i);
                    if (!p) return null;
                    return html`<div class="line" key=${i}>
                        ${p.img &&
                        html`<img class="th" src=${p.img} alt="" />`}<span
                            class="nm"
                            >${p.n}<br /><small>${R(price(p))}</small></span
                        >
                        <button
                            class="q"
                            onClick=${() => chg(i, -1)}
                            aria-label="Remove one"
                        >
                            −</button
                        ><b>${cart[i]}</b
                        ><button
                            class="q"
                            onClick=${() => chg(i, 1)}
                            aria-label="Add one"
                        >
                            +
                        </button>
                    </div>`;
                })}
            </div>
            <div class="sh" style=${{ margin: 0 }}>
                <span>Subtotal</span><span class="sp"></span><b>${R(sub)}</b>
            </div>
            <div class="sh" style=${{ margin: 0 }}>
                <span>Delivery</span><span class="sp"></span
                ><b>${ship ? R(ship) : "Free"}</b>
            </div>
            <div class="sh" style=${{ margin: 0, fontSize: 20 }}>
                <b>Total</b><span class="sp"></span><b>${R(sub + ship)}</b>
            </div>
            ${done
                ? html`<div style=${{ display: "grid", gap: 8 }}>
                      <p class="ok" style=${{ margin: 0 }}>
                          Order placed. We will pack it in the morning.
                      </p>
                      <button class="btn" onClick=${showOrders}>
                          View my orders
                      </button>
                  </div>`
                : user
                ? html`<div style=${{ display: "grid", gap: 8 }}>
                      <input
                          class="fi"
                          placeholder="Delivery suburb"
                          value=${suburb}
                          onChange=${(e) => setSuburb(e.target.value)}
                      />
                      ${err &&
                      html`<p class="wait" style=${{ margin: 0 }}>${err}</p>`}
                      <button
                          class="btn"
                          disabled=${!ids.length || !suburb.trim()}
                          onClick=${place}
                      >
                          Place order
                      </button>
                  </div>`
                : html`<button
                      class="btn"
                      onClick=${() => {
                          setOpen(false);
                          setAuth("login");
                      }}
                  >
                      Sign in to check out
                  </button>`}
        </aside>`}
        ${orders &&
        html`<${Orders} orders=${orders} onClose=${() => setOrders(null)} />`}
        ${auth &&
        html`<${Auth}
            mode=${auth}
            onSubmit=${submit}
            onClose=${() => setAuth(null)}
        />`}
        <section id="top" class="wrap hero">
            <div class="ban">
                <h1>Fresh fruit and vegetables, delivered today.</h1>
                <p>
                    Picked yesterday, packed this morning, at your door by
                    evening.
                </p>
                <div>
                    <a class="cta" href="#shop">Shop now</a
                    ><a class="cta w" href="#deals">Exclusive deals</a>
                </div>
            </div>
            <div class="tiles">
                <div class="tile t1">
                    <b>Up to 30% off</b>Exclusive deals end at midnight
                </div>
                <div class="tile t2">
                    <b>Free delivery</b>On orders over R350
                </div>
            </div>
        </section>
        <section id="deals" class="wrap">
            <div class="pan">
                <div class="sh">
                    <h2>Exclusive sales</h2>
                    <div class="tm" role="timer">
                        <span>${h}</span><span>${m}</span><span>${s}</span>
                    </div>
                    <span class="mute">left today</span>
                </div>
                <div class="row">
                    ${sales.map(
                        (p) => html`<${Prod} key=${p.id} p=${p} add=${add} />`
                    )}
                </div>
            </div>
        </section>
        <section id="shop" class="wrap">
            <div class="pan">
                <div class="sh">
                    <h2>Fresh produce</h2>
                    <span class="sp"></span>
                    <select
                        aria-label="Sort"
                        value=${sort}
                        onChange=${(e) => setSort(e.target.value)}
                    >
                        <option value="">Sort: Featured</option>
                        <option value="low">Price: low to high</option>
                        <option value="high">Price: high to low</option>
                    </select>
                </div>
                <div class="sh">
                    ${["All", "Fruit", "Vegetables"].map(
                        (c) =>
                            html`<button
                                key=${c}
                                class="chip"
                                aria-pressed=${cat === c}
                                onClick=${() => setCat(c)}
                            >
                                ${c}
                            </button>`
                    )}
                </div>
                ${err && html`<p class="wait">${err}</p>`}
                ${!err &&
                P.length > 0 &&
                list.length === 0 &&
                html`<p>No products match your search.</p>`}
                <div class="gr">
                    ${list.map(
                        (p) => html`<${Prod} key=${p.id} p=${p} add=${add} />`
                    )}
                </div>
            </div>
        </section>
        <section id="faq" class="wrap">
            <div class="pan">
                <h2 style=${{ marginBottom: 6 }}>Frequently asked questions</h2>
                ${FAQ.map(
                    (f) =>
                        html`<details key=${f[0]}>
                            <summary>${f[0]}</summary>
                            <p>${f[1]}</p>
                        </details>`
                )}
            </div>
        </section>
        <section id="dashboard" class="wrap">
            <div class="pan">
                <h2>Shop dashboard</h2>
                <p class="mute">
                    Sample figures for the shop owner. Orders placed in the shop
                    are saved to MySQL.
                </p>
                <div class="kpis">
                    <div class="kpi">
                        <span>Revenue this week</span
                        ><b>${R(Q.reduce((a, x) => a + x[1], 0))}</b>
                    </div>
                    <div class="kpi"><span>Orders today</span><b>64</b></div>
                    <div class="kpi"><span>Customers</span><b>1 312</b></div>
                    <div class="kpi">
                        <span>Cart in progress</span><b>${R(sub)}</b>
                    </div>
                </div>
                <div class="two">
                    <div class="kpi">
                        <b style=${{ fontSize: 16 }}>Daily sales</b>
                        <div class="chart">
                            ${Q.map(
                                (x) =>
                                    html`<div
                                        key=${x[0]}
                                        title=${R(x[1])}
                                        style=${{
                                            height: (x[1] / best) * 100 + "%",
                                        }}
                                    >
                                        <i>${x[0]}</i>
                                    </div>`
                            )}
                        </div>
                    </div>
                    <div class="kpi tw">
                        <b style=${{ fontSize: 16 }}>Recent orders</b>
                        <table>
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Customer</th>
                                    <th>Total</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${ORD.map(
                                    (o) =>
                                        html`<tr key=${o[0]}>
                                            <td>${o[0]}</td>
                                            <td>${o[1]}</td>
                                            <td>${R(o[3])}</td>
                                            <td
                                                class=${o[4] === "Delivered"
                                                    ? "ok"
                                                    : "wait"}
                                            >
                                                ${o[4]}
                                            </td>
                                        </tr>`
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </section>
        <section id="about" class="wrap">
            <div class="pan">
                <h2 style=${{ marginBottom: 12 }}>About Frutable</h2>
                <div class="two">
                    <div class="kpi">
                        <h3>From local farms</h3>
                        <p>
                            We buy directly from growers within 200 km, so
                            produce spends less time on trucks and more time at
                            its best.
                        </p>
                    </div>
                    <div class="kpi">
                        <h3>Fair for growers</h3>
                        <p>
                            Farmers set their own prices and we pay them within
                            seven days. Better pay means better crops.
                        </p>
                    </div>
                    <div class="kpi">
                        <h3>Less waste</h3>
                        <p>
                            Odd-shaped produce goes into discounted boxes
                            instead of the bin.
                        </p>
                    </div>
                </div>
            </div>
        </section>
        <footer>
            <div class="wrap">
                <div class="fg">
                    <div>
                        <h3>Frutable</h3>
                        <p>
                            Fresh fruit and vegetables from local farms, packed
                            every morning and delivered to your door.
                        </p>
                    </div>
                    <div>
                        <h4>Shop</h4>
                        <a href="#shop" onClick=${() => setCat("Fruit")}
                            >Fruit</a
                        ><a href="#shop" onClick=${() => setCat("Vegetables")}
                            >Vegetables</a
                        ><a href="#deals">Exclusive sales</a>
                    </div>
                    <div>
                        <h4>Help</h4>
                        <a href="#faq">Questions and answers</a
                        ><a href="#dashboard">Shop dashboard</a
                        ><a href="#about">About us</a>
                    </div>
                    <div>
                        <h4>Delivery</h4>
                        <span class="l"
                            >Gauteng, Western Cape and KwaZulu-Natal</span
                        ><span class="l">Free over R350</span
                        ><span class="l"
                            >Pay by card, instant EFT or Capitec Pay</span
                        >
                    </div>
                </div>
                <div class="fb">
                    © ${new Date().getFullYear()} Frutable. Prices in South
                    African rand (ZAR), VAT included where it applies.
                </div>
            </div>
        </footer>
    </div>`;
}
ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
