/*
   Author: F.O. Kgatlhanye
   Date: 2026/11/30
   Description: Functionality for orders modal
*/

(function () {
    const { useState } = React;
    const html = htm.bind(React.createElement);
    const fmt = (n) => {
        const [a, b] = Number(n).toFixed(2).split(".");
        return [a.replace(/\B(?=(\d{3})+(?!\d))/g, " "), b];
    };
    const R = (n) => "R" + fmt(n).join(".");
    const dt = (d) =>
        d
            ? new Date(d).toLocaleDateString("en-ZA", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
              })
            : "";
    const STEPS = ["Order placed", "Packing", "Out for delivery", "Delivered"];
    const SIDX = { pending: 0, packing: 1, out_for_delivery: 2, delivered: 3 };

    function Orders({ orders, onClose }) {
        return html`<div class="modal" onClick=${onClose}>
            <div
                class="box wide"
                role="dialog"
                aria-label="My orders"
                onClick=${(ev) => ev.stopPropagation()}
            >
                <div class="sh" style=${{ margin: 0 }}>
                    <h2>My orders</h2>
                    <span class="sp"></span>
                    <button class="chip" onClick=${onClose}>Close</button>
                </div>
                ${orders.length === 0 && html`<p>You have no orders yet.</p>`}
                ${orders.map((o) => {
                    const x = SIDX[o.status];
                    return html`<div class="ord" key=${o.id}>
                        <div class="ordh">
                            <b>Order #${o.id}</b
                            ><span class="mute">${dt(o.createdAt)}</span
                            ><b>${R(o.total)}</b>
                        </div>
                        ${o.status === "cancelled"
                            ? html`<p class="wait">Cancelled</p>`
                            : html`<div>
                                  <div
                                      class="steps"
                                      aria-label=${"Order status: " +
                                      (STEPS[x] || "Unknown")}
                                  >
                                      ${STEPS.map(
                                          (t, i) => html`<div
                                              key=${t}
                                              class=${"st" +
                                              (i <= x ? " on" : "")}
                                          >
                                              <i>${i <= x ? "✓" : ""}</i>${t}
                                          </div>`
                                      )}
                                  </div>
                                  ${o.status === "delivered" &&
                                  html`<p
                                      class="ok"
                                      style=${{ margin: "0 0 6px" }}
                                  >
                                      Delivered${o.deliveredAt
                                          ? " on " + dt(o.deliveredAt)
                                          : ""}
                                  </p>`}
                              </div>`}
                        ${o.items.map(
                            (i) => html`<div class="oi" key=${i.name}>
                                ${i.img &&
                                html`<img class="th" src=${i.img} alt="" />`}
                                <span style=${{ flex: 1 }}
                                    >${i.name} × ${i.qty}</span
                                ><span>${R(i.price * i.qty)}</span>
                            </div>`
                        )}
                        <div class="mute" style=${{ marginTop: 6 }}>
                            Delivery to ${o.suburb} ·
                            ${o.delivery ? R(o.delivery) : "Free delivery"}
                        </div>
                    </div>`;
                })}
            </div>
        </div>`;
    }

    window.FrutableOrders = Orders;
})();
