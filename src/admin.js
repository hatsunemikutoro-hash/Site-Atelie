// admin.js — painel de gerenciamento

// =======================
// AUTENTICAÇÃO
// =======================
async function checkAuth() {
  const { data } = await supabase.auth.getUser();
  if (data?.user) {
    showPanel();
    loadAdminProducts();
  } else {
    showLogin();
  }
}

function showLogin() {
  document.getElementById("loginBox").style.display = "flex";
  document.getElementById("adminPanel").style.display = "none";
}

function showPanel() {
  document.getElementById("loginBox").style.display = "none";
  document.getElementById("adminPanel").style.display = "block";
}

async function login() {
  const email    = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const errEl    = document.getElementById("loginError");

  errEl.style.display = "none";

  if (!email || !password) {
    errEl.textContent = "Preencha email e senha.";
    errEl.style.display = "block";
    return;
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    errEl.textContent = "Email ou senha incorretos.";
    errEl.style.display = "block";
    return;
  }

  showPanel();
  loadAdminProducts();
}

async function logout() {
  await supabase.auth.signOut();
  showLogin();
}

// Enter no campo de senha faz login
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("password")?.addEventListener("keydown", e => {
    if (e.key === "Enter") login();
  });
  checkAuth();
});

// =======================
// SALVAR PRODUTO (add ou editar)
// =======================
async function saveProduct() {
  const id       = document.getElementById("editId").value;
  const nome     = document.getElementById("nome").value.trim();
  const preco    = document.getElementById("preco").value;
  const imagem   = document.getElementById("imagem").value.trim();
  const descricao = document.getElementById("descricao").value.trim();
  const msgEl    = document.getElementById("formMsg");

  msgEl.style.display = "none";
  msgEl.className = "form-msg";

  if (!nome || !preco) {
    showFormMsg("Preencha pelo menos nome e preço.", "error");
    return;
  }

  const payload = { nome, preco: parseFloat(preco), imagem_url: imagem, descricao, ativo: true };

  let error;

  if (id) {
    // EDITAR
    ({ error } = await supabase.from("products").update(payload).eq("id", id));
  } else {
    // ADICIONAR
    ({ error } = await supabase.from("products").insert([payload]));
  }

  if (error) {
    console.error(error);
    showFormMsg("Erro ao salvar produto. Verifique o console.", "error");
    return;
  }

  showFormMsg(id ? "Produto atualizado!" : "Produto adicionado!", "success");
  clearForm();
  loadAdminProducts();
}

function showFormMsg(text, type) {
  const el = document.getElementById("formMsg");
  el.textContent = text;
  el.className = `form-msg ${type}`;
  el.style.display = "block";
}

function clearForm() {
  document.getElementById("editId").value   = "";
  document.getElementById("nome").value     = "";
  document.getElementById("preco").value    = "";
  document.getElementById("imagem").value   = "";
  document.getElementById("descricao").value = "";
  document.getElementById("formTitle").textContent = "Adicionar Produto";
  document.getElementById("cancelEdit").style.display = "none";
}

function cancelEdit() {
  clearForm();
  document.getElementById("formMsg").style.display = "none";
}

// =======================
// EDITAR — preenche o form
// =======================
function editProduct(prod) {
  document.getElementById("editId").value    = prod.id;
  document.getElementById("nome").value      = prod.nome;
  document.getElementById("preco").value     = prod.preco;
  document.getElementById("imagem").value    = prod.imagem_url || "";
  document.getElementById("descricao").value = prod.descricao || "";
  document.getElementById("formTitle").textContent = "Editar Produto";
  document.getElementById("cancelEdit").style.display = "inline-block";
  document.getElementById("formMsg").style.display = "none";
  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
}

// =======================
// REMOVER PRODUTO
// =======================
async function deleteProduct(id, nome) {
  if (!confirm(`Remover "${nome}"? Essa ação não pode ser desfeita.`)) return;

  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    alert("Erro ao remover produto.");
    console.error(error);
    return;
  }

  loadAdminProducts();
}

// =======================
// LISTAR PRODUTOS NO ADMIN
// =======================
async function loadAdminProducts() {
  const list    = document.getElementById("productList");
  const loading = document.getElementById("adminLoading");

  loading.style.display = "flex";
  list.innerHTML = "";

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  loading.style.display = "none";

  if (error) {
    list.innerHTML = `<p style="color:#c0392b;">Erro ao carregar produtos.</p>`;
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = `<p class="empty-admin">Nenhum produto cadastrado ainda.</p>`;
    return;
  }

  data.forEach(prod => {
    const precoFormatado = Number(prod.preco).toLocaleString("pt-BR", {
      style: "currency", currency: "BRL"
    });

    const row = document.createElement("div");
    row.className = "product-row";

    row.innerHTML = `
      <div class="product-row-img">
        <img src="${prod.imagem_url || 'https://placehold.co/60x60/f3e8ff/8e44ad?text=?'}"
             alt="${prod.nome}"
             onerror="this.src='https://placehold.co/60x60/f3e8ff/8e44ad?text=?'">
      </div>
      <div class="product-row-info">
        <strong>${prod.nome}</strong>
        <span>${precoFormatado}</span>
        ${prod.descricao ? `<small>${prod.descricao}</small>` : ""}
      </div>
      <div class="product-row-actions">
        <button class="btn-edit" onclick='editProduct(${JSON.stringify(prod)})'>✏️ Editar</button>
        <button class="btn-delete" onclick="deleteProduct('${prod.id}', '${prod.nome.replace(/'/g, "\\'")}')">🗑 Remover</button>
      </div>
    `;

    list.appendChild(row);
  });
}