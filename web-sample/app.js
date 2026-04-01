/* Local Sample App (no deps): data in localStorage */

const LS_KEY = "cs_demo_v1";

const Roles = {
  USER: "USER",
  ADMIN: "ADMIN",
};

const ItemStatus = {
  PENDING: "PENDING",
  LISTED: "LISTED",
  SOLD: "SOLD",
  REMOVED: "REMOVED",
  REJECTED: "REJECTED",
};

const TxStatus = {
  INTENT: "INTENT",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
};

const ReportStatus = {
  OPEN: "OPEN",
  RESOLVED: "RESOLVED",
  IGNORED: "IGNORED",
};

function uid(prefix = "") {
  return (
    prefix +
    Math.random().toString(16).slice(2) +
    "-" +
    Date.now().toString(16) +
    "-" +
    Math.random().toString(16).slice(2)
  );
}

function nowISO() {
  return new Date().toISOString();
}

function safeParseJson(s, fallback) {
  try {
    return JSON.parse(s);
  } catch {
    return fallback;
  }
}

function loadState() {
  const raw = localStorage.getItem(LS_KEY);
  const st = safeParseJson(raw, null);
  if (!st) return null;
  return st;
}

function saveState(st) {
  localStorage.setItem(LS_KEY, JSON.stringify(st));
}

function seed() {
  const adminId = uid("u_");
  const aliceId = uid("u_");
  const bobId = uid("u_");

  const cat = [
    { id: "textbook", name: "教材" },
    { id: "electronics", name: "电子产品" },
    { id: "daily", name: "日用品" },
    { id: "other", name: "其他" },
  ];

  const item1 = {
    id: uid("i_"),
    title: "高等数学（同济第七版）",
    description: "九成新，无涂写。可当面交易。",
    price: 25,
    condition: "9/10",
    categoryId: "textbook",
    status: ItemStatus.LISTED,
    sellerId: aliceId,
    createdAt: nowISO(),
    updatedAt: nowISO(),
    images: [],
  };

  const item2 = {
    id: uid("i_"),
    title: "蓝牙耳机（支持降噪）",
    description: "自用，功能正常，配件齐。小刀可。",
    price: 99,
    condition: "8/10",
    categoryId: "electronics",
    status: ItemStatus.PENDING,
    sellerId: bobId,
    createdAt: nowISO(),
    updatedAt: nowISO(),
    images: [],
  };

  return {
    meta: { version: 1, seededAt: nowISO() },
    session: { userId: null },
    users: [
      {
        id: adminId,
        campusId: "admin",
        password: "admin123",
        role: Roles.ADMIN,
        nickname: "管理员",
        createdAt: nowISO(),
      },
      {
        id: aliceId,
        campusId: "20240001",
        password: "123456",
        role: Roles.USER,
        nickname: "Alice",
        createdAt: nowISO(),
      },
      {
        id: bobId,
        campusId: "20240002",
        password: "123456",
        role: Roles.USER,
        nickname: "Bob",
        createdAt: nowISO(),
      },
    ],
    categories: cat,
    items: [item1, item2],
    chats: [],
    messages: [],
    transactions: [],
    reviews: [],
    reports: [],
    moderationLogs: [],
  };
}

function ensureState() {
  let st = loadState();
  if (!st) {
    st = seed();
    saveState(st);
  }
  return st;
}

function getUser(st, userId) {
  return st.users.find((u) => u.id === userId) || null;
}

function getSessionUser(st) {
  const uid_ = st.session?.userId;
  if (!uid_) return null;
  return getUser(st, uid_);
}

function requireAuth(st) {
  const u = getSessionUser(st);
  if (!u) throw new Error("请先登录");
  return u;
}

function isAdmin(u) {
  return u?.role === Roles.ADMIN;
}

function toast({ title, desc = "", variant = "" }) {
  const root = document.getElementById("toastRoot");
  const el = document.createElement("div");
  el.className = "toast " + variant;
  el.innerHTML = `<div class="toast-title"></div><div class="toast-desc"></div>`;
  el.querySelector(".toast-title").textContent = title;
  el.querySelector(".toast-desc").textContent = desc;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    el.style.transition = "all .25s ease";
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

function fmtMoney(n) {
  const x = Number(n);
  if (Number.isNaN(x)) return "¥0";
  return "¥" + x.toFixed(0);
}

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function openModal({ title, bodyHtml, actions = [] }) {
  const root = document.getElementById("modalRoot");
  root.classList.remove("hidden");
  root.setAttribute("aria-hidden", "false");
  root.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div class="modal-title">${esc(title)}</div>
        <div class="spacer"></div>
        <button class="btn btn-ghost" id="modalClose">关闭</button>
      </div>
      <div class="modal-body">
        ${bodyHtml}
        <div class="row" style="margin-top:12px; justify-content:flex-end; gap:8px">
          ${actions
            .map(
              (a, idx) =>
                `<button class="btn ${a.className || ""}" data-action-idx="${idx}">${esc(
                  a.label
                )}</button>`
            )
            .join("")}
        </div>
      </div>
    </div>
  `;
  const close = () => {
    root.classList.add("hidden");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = "";
  };
  root.addEventListener(
    "click",
    (e) => {
      if (e.target === root) close();
    },
    { once: true }
  );
  root.querySelector("#modalClose").addEventListener("click", close);
  root.querySelectorAll("[data-action-idx]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.getAttribute("data-action-idx"));
      const act = actions[idx];
      if (!act) return;
      try {
        const res = await act.onClick?.({ close });
        if (res !== false) close();
      } catch (e) {
        toast({ title: "操作失败", desc: String(e?.message || e), variant: "bad" });
      }
    });
  });
}

function setActiveNav(route) {
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-route") === route);
  });
}

function mount(html) {
  document.getElementById("view").innerHTML = html;
}

function updateTopbar(st) {
  const u = getSessionUser(st);
  const who = document.getElementById("whoami");
  const btnLogout = document.getElementById("btnLogout");
  if (!u) {
    who.textContent = "未登录";
    btnLogout.classList.add("hidden");
  } else {
    who.textContent = `${u.nickname}（${u.campusId}） · ${u.role === Roles.ADMIN ? "管理员" : "用户"}`;
    btnLogout.classList.remove("hidden");
  }
  const navAdmin = document.getElementById("navAdmin");
  if (u && isAdmin(u)) navAdmin.classList.remove("hidden");
  else navAdmin.classList.add("hidden");
}

function loginView() {
  mount(`
    <div class="grid">
      <div class="card" style="grid-column: span 12;">
        <h3>登录</h3>
        <p>使用校园ID登录（演示：admin/admin123 或 20240001/123456）。</p>
        <div class="grid">
          <div style="grid-column: span 6;" class="field">
            <div class="label">校园ID</div>
            <input class="input" id="loginCampusId" placeholder="例如 20240001" />
          </div>
          <div style="grid-column: span 6;" class="field">
            <div class="label">密码</div>
            <input class="input" id="loginPassword" type="password" placeholder="密码" />
          </div>
        </div>
        <div class="row" style="margin-top:8px">
          <button class="btn btn-primary" id="btnDoLogin">登录</button>
          <button class="btn" id="btnGoRegister">没有账号？注册</button>
          <div class="spacer"></div>
          <span class="chip">本地样本：数据存浏览器</span>
        </div>
      </div>
    </div>
  `);

  document.getElementById("btnDoLogin").addEventListener("click", () => {
    const campusId = document.getElementById("loginCampusId").value.trim();
    const password = document.getElementById("loginPassword").value;
    const st = ensureState();
    const u = st.users.find((x) => x.campusId === campusId && x.password === password);
    if (!u) {
      toast({ title: "登录失败", desc: "校园ID或密码错误", variant: "bad" });
      return;
    }
    st.session.userId = u.id;
    saveState(st);
    updateTopbar(st);
    toast({ title: "登录成功", desc: `欢迎，${u.nickname}` , variant: "ok" });
    routeTo("market");
  });

  document.getElementById("btnGoRegister").addEventListener("click", () => {
    openModal({
      title: "注册账号（演示）",
      bodyHtml: `
        <div class="grid">
          <div style="grid-column: span 6;" class="field">
            <div class="label">校园ID（唯一）</div>
            <input class="input" id="regCampusId" placeholder="例如 20240123" />
          </div>
          <div style="grid-column: span 6;" class="field">
            <div class="label">昵称</div>
            <input class="input" id="regNickname" placeholder="例如 小明" />
          </div>
          <div style="grid-column: span 12;" class="field">
            <div class="label">密码</div>
            <input class="input" id="regPassword" type="password" placeholder="至少 6 位" />
          </div>
        </div>
      `,
      actions: [
        {
          label: "创建账号",
          className: "btn-primary",
          onClick: () => {
            const campusId = document.getElementById("regCampusId").value.trim();
            const nickname = document.getElementById("regNickname").value.trim();
            const password = document.getElementById("regPassword").value;
            if (!campusId || !nickname || password.length < 6) {
              toast({ title: "请完善信息", desc: "校园ID/昵称必填，密码至少6位", variant: "warn" });
              return false;
            }
            const st = ensureState();
            if (st.users.some((u) => u.campusId === campusId)) {
              toast({ title: "注册失败", desc: "该校园ID已存在", variant: "bad" });
              return false;
            }
            const u = { id: uid("u_"), campusId, password, role: Roles.USER, nickname, createdAt: nowISO() };
            st.users.push(u);
            st.session.userId = u.id;
            saveState(st);
            updateTopbar(st);
            toast({ title: "注册成功", desc: "已自动登录", variant: "ok" });
            routeTo("market");
          },
        },
      ],
    });
  });
}

function marketView() {
  const st = ensureState();
  const u = getSessionUser(st);
  if (!u) return loginView();

  const categories = [{ id: "all", name: "全部" }, ...st.categories];
  const state = { q: "", cat: "all", status: "LISTED" };

  const renderList = () => {
    const q = state.q.toLowerCase();
    const items = st.items
      .filter((it) => {
        if (state.status === "LISTED") return it.status === ItemStatus.LISTED;
        if (state.status === "MINE") return it.sellerId === u.id;
        return true;
      })
      .filter((it) => (state.cat === "all" ? true : it.categoryId === state.cat))
      .filter((it) => (q ? (it.title + " " + it.description).toLowerCase().includes(q) : true))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    const rows = items
      .map((it) => {
        const seller = st.users.find((x) => x.id === it.sellerId);
        const cat = st.categories.find((c) => c.id === it.categoryId)?.name || "—";
        const statusBadge =
          it.status === ItemStatus.LISTED
            ? `<span class="badge ok">上架</span>`
            : it.status === ItemStatus.PENDING
            ? `<span class="badge warn">待审</span>`
            : it.status === ItemStatus.SOLD
            ? `<span class="badge">已售</span>`
            : it.status === ItemStatus.REJECTED
            ? `<span class="badge bad">已拒绝</span>`
            : `<span class="badge">下架</span>`;
        return `
          <div class="card" style="grid-column: span 6;">
            <div class="row">
              <h3 style="margin:0">${esc(it.title)}</h3>
              <div class="spacer"></div>
              ${statusBadge}
            </div>
            <p>${esc(it.description)}</p>
            <div class="row" style="margin-top:8px">
              <span class="chip">${esc(cat)}</span>
              <span class="chip">${esc(it.condition)}</span>
              <span class="chip">${fmtMoney(it.price)}</span>
              <div class="spacer"></div>
              <span class="muted" style="font-size:12px">卖家：${esc(seller?.nickname || "未知")}</span>
            </div>
            <div class="row" style="margin-top:10px; justify-content:flex-end">
              <button class="btn" data-item-view="${it.id}">详情</button>
              <button class="btn btn-primary" data-item-chat="${it.id}">私信</button>
            </div>
          </div>
        `;
      })
      .join("");

    document.getElementById("marketList").innerHTML =
      rows || `<div class="card" style="grid-column: span 12;"><p>没有匹配的商品。</p></div>`;
  };

  mount(`
    <div class="row" style="margin-bottom:10px">
      <div class="chip">市场</div>
      <div class="spacer"></div>
      <button class="btn btn-ok" id="btnQuickPost">快速发布</button>
    </div>

    <div class="card">
      <div class="grid">
        <div style="grid-column: span 5" class="field">
          <div class="label">关键词</div>
          <input class="input" id="marketQ" placeholder="搜索标题/描述" />
        </div>
        <div style="grid-column: span 4" class="field">
          <div class="label">分类</div>
          <select class="select" id="marketCat">
            ${categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
          </select>
        </div>
        <div style="grid-column: span 3" class="field">
          <div class="label">视图</div>
          <select class="select" id="marketStatus">
            <option value="LISTED">只看上架</option>
            <option value="MINE">我的发布</option>
            <option value="ALL">全部状态</option>
          </select>
        </div>
      </div>
    </div>

    <div class="grid" id="marketList" style="margin-top:12px"></div>
  `);

  document.getElementById("marketQ").addEventListener("input", (e) => {
    state.q = e.target.value;
    renderList();
  });
  document.getElementById("marketCat").addEventListener("change", (e) => {
    state.cat = e.target.value;
    renderList();
  });
  document.getElementById("marketStatus").addEventListener("change", (e) => {
    state.status = e.target.value;
    renderList();
  });

  document.getElementById("btnQuickPost").addEventListener("click", () => {
    routeTo("post");
  });

  document.getElementById("marketList").addEventListener("click", (e) => {
    const viewId = e.target?.getAttribute?.("data-item-view");
    const chatId = e.target?.getAttribute?.("data-item-chat");
    if (viewId) openItemDetail(viewId);
    if (chatId) openChatForItem(chatId);
  });

  renderList();
}

function openItemDetail(itemId) {
  const st = ensureState();
  const u = requireAuth(st);
  const it = st.items.find((x) => x.id === itemId);
  if (!it) return toast({ title: "不存在", desc: "商品已被删除", variant: "bad" });
  const seller = st.users.find((x) => x.id === it.sellerId);
  const cat = st.categories.find((c) => c.id === it.categoryId)?.name || "—";

  const canEdit = it.sellerId === u.id || isAdmin(u);
  const canBuy = it.status === ItemStatus.LISTED && it.sellerId !== u.id;

  openModal({
    title: "商品详情",
    bodyHtml: `
      <div class="grid">
        <div style="grid-column: span 12" class="card">
          <div class="row">
            <div class="chip">${esc(cat)}</div>
            <div class="chip">${esc(it.condition)}</div>
            <div class="spacer"></div>
            <div class="chip">${fmtMoney(it.price)}</div>
          </div>
          <h3 style="margin-top:10px">${esc(it.title)}</h3>
          <p>${esc(it.description)}</p>
          <p class="muted">卖家：${esc(seller?.nickname || "未知")}（${esc(seller?.campusId || "—")}）</p>
        </div>
      </div>
    `,
    actions: [
      ...(canBuy
        ? [
            {
              label: "发起交易意向",
              className: "btn-primary",
              onClick: () => {
                const tx = {
                  id: uid("t_"),
                  itemId: it.id,
                  buyerId: u.id,
                  sellerId: it.sellerId,
                  status: TxStatus.INTENT,
                  createdAt: nowISO(),
                  updatedAt: nowISO(),
                };
                st.transactions.push(tx);
                saveState(st);
                toast({ title: "已创建交易意向", desc: "可在“交易”中查看/完成", variant: "ok" });
              },
            },
          ]
        : []),
      {
        label: "私信卖家",
        className: "btn",
        onClick: () => openChatForItem(it.id),
      },
      ...(canEdit
        ? [
            {
              label: "编辑",
              className: "btn",
              onClick: () => {
                routeTo("post", { editItemId: it.id });
              },
            },
            {
              label: it.status === ItemStatus.SOLD ? "已售" : "标记已售",
              className: "btn-ok",
              onClick: () => {
                it.status = ItemStatus.SOLD;
                it.updatedAt = nowISO();
                saveState(st);
                toast({ title: "已标记为已售", variant: "ok" });
              },
            },
            {
              label: "下架",
              className: "btn-danger",
              onClick: () => {
                it.status = ItemStatus.REMOVED;
                it.updatedAt = nowISO();
                saveState(st);
                toast({ title: "已下架", variant: "warn" });
              },
            },
          ]
        : []),
      {
        label: "举报",
        className: "btn-warn",
        onClick: () => {
          openModal({
            title: "举报商品",
            bodyHtml: `
              <div class="field">
                <div class="label">原因</div>
                <textarea class="textarea" id="reportReason" placeholder="例如：虚假信息/诈骗/违规内容"></textarea>
              </div>
            `,
            actions: [
              {
                label: "提交举报",
                className: "btn-primary",
                onClick: () => {
                  const reason = document.getElementById("reportReason").value.trim();
                  if (!reason) {
                    toast({ title: "请填写原因", variant: "warn" });
                    return false;
                  }
                  st.reports.push({
                    id: uid("r_"),
                    reporterId: u.id,
                    targetType: "ITEM",
                    targetId: it.id,
                    reason,
                    status: ReportStatus.OPEN,
                    createdAt: nowISO(),
                    resolvedAt: null,
                    resolution: null,
                  });
                  saveState(st);
                  toast({ title: "举报已提交", desc: "管理员将处理", variant: "ok" });
                },
              },
            ],
          });
          return false;
        },
      },
    ],
  });
}

function postView(routeParams = {}) {
  const st = ensureState();
  const u = getSessionUser(st);
  if (!u) return loginView();

  const editItemId = routeParams.editItemId || null;
  const editing = editItemId ? st.items.find((x) => x.id === editItemId) : null;
  if (editItemId && !editing) {
    toast({ title: "编辑失败", desc: "商品不存在", variant: "bad" });
    return routeTo("market");
  }
  if (editing && editing.sellerId !== u.id && !isAdmin(u)) {
    toast({ title: "无权限", desc: "只能编辑自己的商品", variant: "bad" });
    return routeTo("market");
  }

  mount(`
    <div class="row" style="margin-bottom:10px">
      <div class="chip">${editing ? "编辑商品" : "发布商品"}</div>
      <div class="spacer"></div>
      <span class="muted" style="font-size:12px">发布后进入待审，管理员通过后上架（演示）</span>
    </div>

    <div class="card">
      <div class="grid">
        <div style="grid-column: span 7" class="field">
          <div class="label">标题</div>
          <input class="input" id="itTitle" placeholder="例如：线性代数教材（九成新）" />
        </div>
        <div style="grid-column: span 5" class="field">
          <div class="label">分类</div>
          <select class="select" id="itCat">
            ${st.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
          </select>
        </div>

        <div style="grid-column: span 4" class="field">
          <div class="label">价格（元）</div>
          <input class="input" id="itPrice" type="number" min="0" step="1" placeholder="例如 30" />
        </div>
        <div style="grid-column: span 4" class="field">
          <div class="label">成色</div>
          <input class="input" id="itCond" placeholder="例如 9/10" />
        </div>
        <div style="grid-column: span 4" class="field">
          <div class="label">状态</div>
          <select class="select" id="itStatus">
            <option value="${ItemStatus.PENDING}">待审</option>
            <option value="${ItemStatus.LISTED}">上架</option>
            <option value="${ItemStatus.SOLD}">已售</option>
            <option value="${ItemStatus.REMOVED}">下架</option>
          </select>
        </div>

        <div style="grid-column: span 12" class="field">
          <div class="label">描述</div>
          <textarea class="textarea" id="itDesc" placeholder="描述商品情况、交易方式等"></textarea>
        </div>
      </div>

      <div class="row" style="justify-content:flex-end; margin-top:8px">
        ${editing ? `<button class="btn btn-danger" id="btnDelete">删除</button>` : ``}
        <button class="btn" id="btnCancel">取消</button>
        <button class="btn btn-primary" id="btnSave">${editing ? "保存" : "发布"}</button>
      </div>
    </div>
  `);

  const setVal = (id, v) => (document.getElementById(id).value = v ?? "");
  if (editing) {
    setVal("itTitle", editing.title);
    setVal("itCat", editing.categoryId);
    setVal("itPrice", editing.price);
    setVal("itCond", editing.condition);
    setVal("itStatus", editing.status);
    setVal("itDesc", editing.description);
  } else {
    setVal("itCond", "9/10");
    setVal("itStatus", ItemStatus.PENDING);
  }

  document.getElementById("btnCancel").addEventListener("click", () => routeTo("market"));
  document.getElementById("btnSave").addEventListener("click", () => {
    const title = document.getElementById("itTitle").value.trim();
    const categoryId = document.getElementById("itCat").value;
    const price = Number(document.getElementById("itPrice").value);
    const condition = document.getElementById("itCond").value.trim();
    const status = document.getElementById("itStatus").value;
    const description = document.getElementById("itDesc").value.trim();

    if (!title || !description || !condition || Number.isNaN(price)) {
      toast({ title: "请完善信息", desc: "标题/描述/成色必填，价格需为数字", variant: "warn" });
      return;
    }

    if (editing) {
      editing.title = title;
      editing.categoryId = categoryId;
      editing.price = price;
      editing.condition = condition;
      editing.status = status;
      editing.description = description;
      editing.updatedAt = nowISO();
      st.moderationLogs.push({
        id: uid("ml_"),
        adminId: isAdmin(u) ? u.id : null,
        action: "ITEM_EDIT",
        targetId: editing.id,
        createdAt: nowISO(),
        note: "编辑商品信息",
      });
      saveState(st);
      toast({ title: "已保存", variant: "ok" });
      routeTo("market");
      return;
    }

    const item = {
      id: uid("i_"),
      title,
      categoryId,
      price,
      condition,
      status,
      description,
      sellerId: u.id,
      createdAt: nowISO(),
      updatedAt: nowISO(),
      images: [],
    };
    // 普通用户发布默认走待审；管理员可直接上架
    if (!isAdmin(u)) item.status = ItemStatus.PENDING;
    st.items.push(item);
    saveState(st);
    toast({ title: "发布成功", desc: item.status === ItemStatus.PENDING ? "等待管理员审核" : "已上架", variant: "ok" });
    routeTo("market");
  });

  if (editing) {
    document.getElementById("btnDelete").addEventListener("click", () => {
      openModal({
        title: "确认删除",
        bodyHtml: `<p class="muted">删除后不可恢复（本地样本）。</p>`,
        actions: [
          {
            label: "删除",
            className: "btn-danger",
            onClick: () => {
              st.items = st.items.filter((x) => x.id !== editing.id);
              // 清理关联会话/消息/交易（简单处理）
              st.chats = st.chats.filter((c) => c.itemId !== editing.id);
              st.messages = st.messages.filter((m) => m.itemId !== editing.id);
              st.transactions = st.transactions.filter((t) => t.itemId !== editing.id);
              saveState(st);
              toast({ title: "已删除", variant: "warn" });
              routeTo("market");
            },
          },
        ],
      });
    });
  }
}

function getOrCreateChat(st, { itemId, buyerId, sellerId }) {
  let chat = st.chats.find((c) => c.itemId === itemId && c.buyerId === buyerId && c.sellerId === sellerId);
  if (!chat) {
    chat = { id: uid("c_"), itemId, buyerId, sellerId, createdAt: nowISO(), updatedAt: nowISO() };
    st.chats.push(chat);
  }
  return chat;
}

function openChatForItem(itemId) {
  const st = ensureState();
  const u = requireAuth(st);
  const it = st.items.find((x) => x.id === itemId);
  if (!it) return toast({ title: "不存在", desc: "商品已被删除", variant: "bad" });
  const sellerId = it.sellerId;
  const buyerId = u.id === sellerId ? null : u.id;
  if (!buyerId) {
    toast({ title: "提示", desc: "你是卖家，可在“私信”查看会话", variant: "warn" });
    routeTo("chats");
    return;
  }
  const chat = getOrCreateChat(st, { itemId: it.id, buyerId, sellerId });
  saveState(st);
  routeTo("chats", { openChatId: chat.id });
}

function chatsView(routeParams = {}) {
  const st = ensureState();
  const u = getSessionUser(st);
  if (!u) return loginView();

  const myChats = st.chats
    .filter((c) => c.buyerId === u.id || c.sellerId === u.id)
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  const chatListHtml =
    myChats
      .map((c) => {
        const it = st.items.find((x) => x.id === c.itemId);
        const otherId = c.buyerId === u.id ? c.sellerId : c.buyerId;
        const other = st.users.find((x) => x.id === otherId);
        return `
          <button class="nav-item" style="margin:0; border-radius:12px" data-open-chat="${c.id}">
            <div style="font-weight:700">${esc(other?.nickname || "未知")} · <span class="muted">${esc(it?.title || "商品已删除")}</span></div>
            <div class="muted" style="font-size:12px">更新：${esc(new Date(c.updatedAt).toLocaleString())}</div>
          </button>
        `;
      })
      .join("") ||
    `<div class="card"><p>还没有会话。去市场找商品并私信卖家。</p></div>`;

  mount(`
    <div class="grid">
      <div class="card" style="grid-column: span 4; padding:10px">
        <div class="row" style="margin-bottom:8px">
          <div class="chip">会话</div>
          <div class="spacer"></div>
        </div>
        <div style="display:grid; gap:8px" id="chatList">${chatListHtml}</div>
      </div>

      <div class="card" style="grid-column: span 8;" id="chatPanel">
        <h3>选择一个会话</h3>
        <p>点击左侧会话列表进入聊天。</p>
      </div>
    </div>
  `);

  const openChat = (chatId) => {
    const chat = st.chats.find((c) => c.id === chatId);
    if (!chat) return;
    const it = st.items.find((x) => x.id === chat.itemId);
    const otherId = chat.buyerId === u.id ? chat.sellerId : chat.buyerId;
    const other = st.users.find((x) => x.id === otherId);
    const msgs = st.messages
      .filter((m) => m.chatId === chat.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));

    const msgHtml =
      msgs
        .map((m) => {
          const mine = m.senderId === u.id;
          return `
            <div class="card" style="padding:10px; border-radius:14px; margin:8px 0; background:${
              mine ? "rgba(110,168,255,.10)" : "rgba(255,255,255,.03)"
            }">
              <div class="row">
                <div style="font-weight:700">${mine ? "我" : esc(other?.nickname || "对方")}</div>
                <div class="spacer"></div>
                <div class="muted" style="font-size:12px">${esc(new Date(m.createdAt).toLocaleString())}</div>
              </div>
              <div style="margin-top:6px; color:var(--text); line-height:1.55">${esc(m.content)}</div>
            </div>
          `;
        })
        .join("") || `<p class="muted">暂无消息，打个招呼吧。</p>`;

    document.getElementById("chatPanel").innerHTML = `
      <div class="row">
        <div>
          <div class="chip">聊天</div>
          <div style="margin-top:6px; font-weight:800">${esc(other?.nickname || "未知")}</div>
          <div class="muted" style="font-size:12px">商品：${esc(it?.title || "商品已删除")}</div>
        </div>
        <div class="spacer"></div>
        <button class="btn" id="btnViewItem">查看商品</button>
      </div>
      <div style="margin-top:10px; max-height: 52vh; overflow:auto; padding-right:6px" id="msgBox">
        ${msgHtml}
      </div>
      <div class="field" style="margin-top:10px">
        <div class="label">发送消息</div>
        <textarea class="textarea" id="msgInput" placeholder="输入内容..."></textarea>
      </div>
      <div class="row" style="justify-content:flex-end">
        <button class="btn btn-primary" id="btnSend">发送</button>
      </div>
    `;
    document.getElementById("btnViewItem").addEventListener("click", () => {
      if (it) openItemDetail(it.id);
      else toast({ title: "商品已删除", variant: "warn" });
    });
    document.getElementById("btnSend").addEventListener("click", () => {
      const content = document.getElementById("msgInput").value.trim();
      if (!content) return;
      st.messages.push({
        id: uid("m_"),
        chatId: chat.id,
        itemId: chat.itemId,
        senderId: u.id,
        content,
        createdAt: nowISO(),
      });
      chat.updatedAt = nowISO();
      saveState(st);
      toast({ title: "已发送", variant: "ok" });
      routeTo("chats", { openChatId: chat.id });
    });
    setTimeout(() => {
      const box = document.getElementById("msgBox");
      if (box) box.scrollTop = box.scrollHeight;
    }, 0);
  };

  document.getElementById("chatList").addEventListener("click", (e) => {
    const id = e.target?.closest?.("[data-open-chat]")?.getAttribute?.("data-open-chat");
    if (id) openChat(id);
  });

  if (routeParams.openChatId) openChat(routeParams.openChatId);
}

function ordersView() {
  const st = ensureState();
  const u = getSessionUser(st);
  if (!u) return loginView();

  const myTx = st.transactions
    .filter((t) => t.buyerId === u.id || t.sellerId === u.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const rows =
    myTx
      .map((t) => {
        const it = st.items.find((x) => x.id === t.itemId);
        const buyer = st.users.find((x) => x.id === t.buyerId);
        const seller = st.users.find((x) => x.id === t.sellerId);
        const badge =
          t.status === TxStatus.INTENT
            ? `<span class="badge warn">意向</span>`
            : t.status === TxStatus.COMPLETED
            ? `<span class="badge ok">完成</span>`
            : `<span class="badge">取消</span>`;
        const canComplete = t.status === TxStatus.INTENT && (t.buyerId === u.id || t.sellerId === u.id);
        const canReview = t.status === TxStatus.COMPLETED;
        return `
          <tr>
            <td>${esc(it?.title || "商品已删除")}</td>
            <td>${esc(seller?.nickname || "—")}</td>
            <td>${esc(buyer?.nickname || "—")}</td>
            <td>${badge}</td>
            <td class="muted">${esc(new Date(t.createdAt).toLocaleString())}</td>
            <td>
              <div class="row" style="gap:8px">
                <button class="btn" data-tx-view="${t.id}">详情</button>
                ${canComplete ? `<button class="btn btn-ok" data-tx-complete="${t.id}">完成</button>` : ``}
                ${canComplete ? `<button class="btn" data-tx-cancel="${t.id}">取消</button>` : ``}
                ${canReview ? `<button class="btn btn-primary" data-tx-review="${t.id}">评价</button>` : ``}
              </div>
            </td>
          </tr>
        `;
      })
      .join("") ||
    `<tr><td colspan="6" class="muted">暂无交易记录。可在商品详情“发起交易意向”。</td></tr>`;

  mount(`
    <div class="row" style="margin-bottom:10px">
      <div class="chip">交易记录</div>
      <div class="spacer"></div>
      <span class="muted" style="font-size:12px">演示：意向→完成后可互评</span>
    </div>
    <table class="table">
      <thead>
        <tr>
          <th>商品</th>
          <th>卖家</th>
          <th>买家</th>
          <th>状态</th>
          <th>创建时间</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody id="txBody">${rows}</tbody>
    </table>
  `);

  document.getElementById("txBody").addEventListener("click", (e) => {
    const viewId = e.target?.getAttribute?.("data-tx-view");
    const completeId = e.target?.getAttribute?.("data-tx-complete");
    const cancelId = e.target?.getAttribute?.("data-tx-cancel");
    const reviewId = e.target?.getAttribute?.("data-tx-review");

    const st2 = ensureState();
    const u2 = requireAuth(st2);
    const tx = (id) => st2.transactions.find((x) => x.id === id);

    if (viewId) {
      const t = tx(viewId);
      if (!t) return;
      const it = st2.items.find((x) => x.id === t.itemId);
      openModal({
        title: "交易详情",
        bodyHtml: `
          <div class="card">
            <p><b>商品</b>：${esc(it?.title || "商品已删除")}</p>
            <p><b>状态</b>：${esc(t.status)}</p>
            <p><b>创建</b>：${esc(new Date(t.createdAt).toLocaleString())}</p>
          </div>
        `,
        actions: [{ label: "关闭", className: "btn" }],
      });
    }

    const act = (id, nextStatus) => {
      const t = tx(id);
      if (!t) return;
      if (t.status !== TxStatus.INTENT) return;
      if (t.buyerId !== u2.id && t.sellerId !== u2.id) return;
      t.status = nextStatus;
      t.updatedAt = nowISO();
      // 完成时，自动把商品标记已售（若还在上架/待审）
      if (nextStatus === TxStatus.COMPLETED) {
        const it = st2.items.find((x) => x.id === t.itemId);
        if (it && it.status !== ItemStatus.REMOVED) it.status = ItemStatus.SOLD;
      }
      saveState(st2);
      routeTo("orders");
      toast({ title: "已更新", desc: `交易状态：${nextStatus}`, variant: "ok" });
    };

    if (completeId) act(completeId, TxStatus.COMPLETED);
    if (cancelId) act(cancelId, TxStatus.CANCELLED);

    if (reviewId) {
      const t = tx(reviewId);
      if (!t || t.status !== TxStatus.COMPLETED) return;
      const toUserId = t.buyerId === u2.id ? t.sellerId : t.buyerId;
      const toUser = st2.users.find((x) => x.id === toUserId);
      openModal({
        title: "提交评价",
        bodyHtml: `
          <div class="card">
            <p class="muted">评价对象：<b>${esc(toUser?.nickname || "未知")}</b></p>
            <div class="field">
              <div class="label">评分（1-5）</div>
              <input class="input" id="rvScore" type="number" min="1" max="5" step="1" value="5" />
            </div>
            <div class="field">
              <div class="label">评价内容</div>
              <textarea class="textarea" id="rvText" placeholder="描述交易体验"></textarea>
            </div>
          </div>
        `,
        actions: [
          {
            label: "提交",
            className: "btn-primary",
            onClick: () => {
              const score = Number(document.getElementById("rvScore").value);
              const text = document.getElementById("rvText").value.trim();
              if (!(score >= 1 && score <= 5) || !text) {
                toast({ title: "请填写完整", desc: "评分1-5，内容必填", variant: "warn" });
                return false;
              }
              const existed = st2.reviews.find((r) => r.transactionId === t.id && r.fromUserId === u2.id);
              if (existed) {
                toast({ title: "已评价", desc: "每个交易每人只能评一次（演示）", variant: "warn" });
                return false;
              }
              st2.reviews.push({
                id: uid("rv_"),
                transactionId: t.id,
                fromUserId: u2.id,
                toUserId,
                score,
                text,
                createdAt: nowISO(),
              });
              saveState(st2);
              toast({ title: "评价成功", variant: "ok" });
              routeTo("orders");
            },
          },
        ],
      });
    }
  });
}

function meView() {
  const st = ensureState();
  const u = getSessionUser(st);
  if (!u) return loginView();

  const myItems = st.items.filter((it) => it.sellerId === u.id);
  const myTx = st.transactions.filter((t) => t.buyerId === u.id || t.sellerId === u.id);
  const myReviewsToMe = st.reviews.filter((r) => r.toUserId === u.id);
  const avg =
    myReviewsToMe.length === 0
      ? null
      : myReviewsToMe.reduce((sum, r) => sum + Number(r.score || 0), 0) / myReviewsToMe.length;

  mount(`
    <div class="grid">
      <div class="card" style="grid-column: span 12;">
        <div class="row">
          <div class="chip">我的</div>
          <div class="spacer"></div>
          <span class="chip">${u.role === Roles.ADMIN ? "管理员" : "普通用户"}</span>
        </div>
        <h3 style="margin-top:10px">${esc(u.nickname)}</h3>
        <p class="muted">校园ID：${esc(u.campusId)} · 注册时间：${esc(new Date(u.createdAt).toLocaleString())}</p>
        <div class="row" style="margin-top:10px; gap:10px">
          <div class="card" style="flex:1">
            <div class="muted" style="font-size:12px">我的发布</div>
            <div style="font-size:22px; font-weight:900">${myItems.length}</div>
          </div>
          <div class="card" style="flex:1">
            <div class="muted" style="font-size:12px">交易记录</div>
            <div style="font-size:22px; font-weight:900">${myTx.length}</div>
          </div>
          <div class="card" style="flex:1">
            <div class="muted" style="font-size:12px">收到评价</div>
            <div style="font-size:22px; font-weight:900">${myReviewsToMe.length}</div>
          </div>
          <div class="card" style="flex:1">
            <div class="muted" style="font-size:12px">平均评分</div>
            <div style="font-size:22px; font-weight:900">${avg ? avg.toFixed(2) : "—"}</div>
          </div>
        </div>
      </div>

      <div class="card" style="grid-column: span 12;">
        <h3>我收到的评价</h3>
        <div style="display:grid; gap:10px">
          ${
            myReviewsToMe
              .slice()
              .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
              .map((r) => {
                const from = st.users.find((x) => x.id === r.fromUserId);
                return `
                  <div class="card">
                    <div class="row">
                      <div style="font-weight:800">${esc(from?.nickname || "未知")}</div>
                      <div class="spacer"></div>
                      <span class="chip">评分 ${esc(r.score)}</span>
                      <span class="muted" style="font-size:12px">${esc(new Date(r.createdAt).toLocaleString())}</span>
                    </div>
                    <p>${esc(r.text)}</p>
                  </div>
                `;
              })
              .join("") || `<p class="muted">暂无评价。</p>`
          }
        </div>
      </div>
    </div>
  `);
}

function adminView() {
  const st = ensureState();
  const u = getSessionUser(st);
  if (!u) return loginView();
  if (!isAdmin(u)) {
    toast({ title: "无权限", desc: "仅管理员可访问", variant: "bad" });
    return routeTo("market");
  }

  const pending = st.items.filter((it) => it.status === ItemStatus.PENDING);
  const openReports = st.reports.filter((r) => r.status === ReportStatus.OPEN);
  const txCompleted = st.transactions.filter((t) => t.status === TxStatus.COMPLETED);

  mount(`
    <div class="row" style="margin-bottom:10px">
      <div class="chip">管理员</div>
      <div class="spacer"></div>
      <span class="muted" style="font-size:12px">演示：审核商品 + 处理举报 + 统计</span>
    </div>

    <div class="row" style="gap:10px">
      <div class="card" style="flex:1">
        <div class="muted" style="font-size:12px">待审商品</div>
        <div style="font-size:22px; font-weight:900">${pending.length}</div>
      </div>
      <div class="card" style="flex:1">
        <div class="muted" style="font-size:12px">未处理举报</div>
        <div style="font-size:22px; font-weight:900">${openReports.length}</div>
      </div>
      <div class="card" style="flex:1">
        <div class="muted" style="font-size:12px">完成交易数</div>
        <div style="font-size:22px; font-weight:900">${txCompleted.length}</div>
      </div>
      <div class="card" style="flex:1">
        <div class="muted" style="font-size:12px">总商品数</div>
        <div style="font-size:22px; font-weight:900">${st.items.length}</div>
      </div>
    </div>

    <div class="grid" style="margin-top:12px">
      <div class="card" style="grid-column: span 7">
        <div class="row" style="margin-bottom:8px">
          <h3 style="margin:0">商品审核</h3>
          <div class="spacer"></div>
        </div>
        <table class="table">
          <thead>
            <tr><th>标题</th><th>卖家</th><th>分类</th><th>操作</th></tr>
          </thead>
          <tbody id="pendingBody">
            ${
              pending
                .map((it) => {
                  const seller = st.users.find((x) => x.id === it.sellerId);
                  const cat = st.categories.find((c) => c.id === it.categoryId)?.name || "—";
                  return `
                    <tr>
                      <td>${esc(it.title)}</td>
                      <td>${esc(seller?.nickname || "—")}</td>
                      <td>${esc(cat)}</td>
                      <td>
                        <div class="row" style="gap:8px">
                          <button class="btn btn-ok" data-approve="${it.id}">通过</button>
                          <button class="btn btn-danger" data-reject="${it.id}">拒绝</button>
                          <button class="btn" data-view="${it.id}">查看</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("") || `<tr><td colspan="4" class="muted">暂无待审商品</td></tr>`
            }
          </tbody>
        </table>
      </div>

      <div class="card" style="grid-column: span 5">
        <div class="row" style="margin-bottom:8px">
          <h3 style="margin:0">举报处理</h3>
          <div class="spacer"></div>
        </div>
        <div id="reportList" style="display:grid; gap:10px">
          ${
            openReports
              .map((r) => {
                const reporter = st.users.find((x) => x.id === r.reporterId);
                const it = r.targetType === "ITEM" ? st.items.find((x) => x.id === r.targetId) : null;
                return `
                  <div class="card">
                    <div class="row">
                      <div style="font-weight:800">${esc(r.targetType)} 举报</div>
                      <div class="spacer"></div>
                      <span class="badge warn">未处理</span>
                    </div>
                    <p class="muted" style="margin-top:6px">举报人：${esc(reporter?.nickname || "—")}</p>
                    <p class="muted">对象：${esc(it?.title || r.targetId)}</p>
                    <p>${esc(r.reason)}</p>
                    <div class="row" style="justify-content:flex-end; gap:8px">
                      <button class="btn btn-danger" data-report-remove="${r.id}">下架商品</button>
                      <button class="btn" data-report-ignore="${r.id}">忽略</button>
                    </div>
                  </div>
                `;
              })
              .join("") || `<p class="muted">暂无举报。</p>`
          }
        </div>
      </div>
    </div>
  `);

  document.getElementById("pendingBody").addEventListener("click", (e) => {
    const approveId = e.target?.getAttribute?.("data-approve");
    const rejectId = e.target?.getAttribute?.("data-reject");
    const viewId = e.target?.getAttribute?.("data-view");
    const st2 = ensureState();
    const it = (id) => st2.items.find((x) => x.id === id);

    if (viewId) return openItemDetail(viewId);
    if (approveId) {
      const x = it(approveId);
      if (!x) return;
      x.status = ItemStatus.LISTED;
      x.updatedAt = nowISO();
      st2.moderationLogs.push({ id: uid("ml_"), adminId: u.id, action: "ITEM_APPROVE", targetId: x.id, createdAt: nowISO(), note: "通过审核" });
      saveState(st2);
      toast({ title: "已通过", variant: "ok" });
      routeTo("admin");
    }
    if (rejectId) {
      const x = it(rejectId);
      if (!x) return;
      x.status = ItemStatus.REJECTED;
      x.updatedAt = nowISO();
      st2.moderationLogs.push({ id: uid("ml_"), adminId: u.id, action: "ITEM_REJECT", targetId: x.id, createdAt: nowISO(), note: "拒绝审核" });
      saveState(st2);
      toast({ title: "已拒绝", variant: "warn" });
      routeTo("admin");
    }
  });

  document.getElementById("reportList").addEventListener("click", (e) => {
    const removeId = e.target?.getAttribute?.("data-report-remove");
    const ignoreId = e.target?.getAttribute?.("data-report-ignore");
    if (!removeId && !ignoreId) return;

    const st2 = ensureState();
    const r = st2.reports.find((x) => x.id === (removeId || ignoreId));
    if (!r) return;
    if (removeId) {
      const it = st2.items.find((x) => x.id === r.targetId);
      if (it) it.status = ItemStatus.REMOVED;
      r.status = ReportStatus.RESOLVED;
      r.resolvedAt = nowISO();
      r.resolution = "ITEM_REMOVED";
      st2.moderationLogs.push({ id: uid("ml_"), adminId: u.id, action: "REPORT_RESOLVE_REMOVE", targetId: r.id, createdAt: nowISO(), note: "处理举报并下架" });
      saveState(st2);
      toast({ title: "已处理并下架", variant: "ok" });
      routeTo("admin");
    }
    if (ignoreId) {
      r.status = ReportStatus.IGNORED;
      r.resolvedAt = nowISO();
      r.resolution = "IGNORED";
      st2.moderationLogs.push({ id: uid("ml_"), adminId: u.id, action: "REPORT_IGNORE", targetId: r.id, createdAt: nowISO(), note: "忽略举报" });
      saveState(st2);
      toast({ title: "已忽略", variant: "warn" });
      routeTo("admin");
    }
  });
}

function settingsModal() {
  const st = ensureState();
  const u = getSessionUser(st);
  openModal({
    title: "设置",
    bodyHtml: `
      <div class="card">
        <p class="muted">本地样本：所有数据保存在浏览器 localStorage（键：${esc(LS_KEY)}）。</p>
        <div class="row" style="gap:10px; margin-top:8px">
          <button class="btn btn-danger" id="btnReset">Reset Demo Data</button>
          <div class="spacer"></div>
          <span class="chip">${u ? "已登录" : "未登录"}</span>
        </div>
      </div>
    `,
    actions: [
      {
        label: "关闭",
        className: "btn",
      },
      {
        label: "重置数据",
        className: "btn-danger",
        onClick: () => {
          localStorage.removeItem(LS_KEY);
          ensureState();
          toast({ title: "已重置", desc: "演示数据已重新初始化", variant: "ok" });
          updateTopbar(ensureState());
          routeTo("market");
        },
      },
    ],
  });

  setTimeout(() => {
    const btn = document.getElementById("btnReset");
    if (btn) btn.addEventListener("click", () => localStorage.removeItem(LS_KEY));
  }, 0);
}

let currentRoute = "market";
let currentParams = {};

function routeTo(route, params = {}) {
  currentRoute = route;
  currentParams = params;
  const st = ensureState();
  updateTopbar(st);
  setActiveNav(route);
  if (route === "market") marketView();
  else if (route === "post") postView(params);
  else if (route === "chats") chatsView(params);
  else if (route === "orders") ordersView();
  else if (route === "me") meView();
  else if (route === "admin") adminView();
  else marketView();
}

function bindNav() {
  document.querySelectorAll(".nav-item[data-route]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = btn.getAttribute("data-route");
      routeTo(r);
    });
  });
}

function main() {
  const st = ensureState();
  updateTopbar(st);
  bindNav();

  document.getElementById("btnLogout").addEventListener("click", () => {
    const st2 = ensureState();
    st2.session.userId = null;
    saveState(st2);
    toast({ title: "已退出", variant: "ok" });
    updateTopbar(st2);
    routeTo("market");
  });
  document.getElementById("btnSettings").addEventListener("click", () => settingsModal());

  // 默认进入市场（未登录会自动显示登录视图）
  routeTo("market");
}

document.addEventListener("DOMContentLoaded", main);

