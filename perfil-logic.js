const usuario = JSON.parse(localStorage.getItem('usuario'));

if (!usuario) {
    window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', () => {
    // Carregar dados iniciais do LocalStorage
    document.getElementById('foto-perfil').src = usuario.foto;
    document.getElementById('nome-input').value = usuario.nome;
    document.getElementById('cor-input').value = usuario.cor || '#e50914';

    carregarFavoritosMySQL();
    gerarOpcoesAvatar();
});

// Salvar no MySQL
document.getElementById('form-perfil').addEventListener('submit', async (e) => {
    e.preventDefault();
    const novoNome = document.getElementById('nome-input').value;
    const novaCor = document.getElementById('cor-input').value;

    const response = await fetch('http://localhost:3000/api/usuario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email: usuario.email,
            nome: novoNome,
            foto: usuario.foto,
            cor: novaCor
        })
    });

    if (response.ok) {
        usuario.nome = novoNome;
        usuario.cor = novaCor;
        localStorage.setItem('usuario', JSON.stringify(usuario));
        alert('Perfil atualizado no Banco de Dados!');
    }
});

async function carregarFavoritosMySQL() {
    // Aqui você pode criar uma rota GET no seu servidor para buscar os favoritos do banco
    // Por enquanto, vamos focar em salvar. 
    console.log("Buscando favoritos do email:", usuario.email);
}

function gerarOpcoesAvatar() {
    const selector = document.getElementById('avatar-selector');
    for (let i = 1; i <= 10; i++) {
        const img = document.createElement('img');
        img.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${i}`;
        img.className = 'avatar-option';
        img.onclick = () => {
            usuario.foto = img.src;
            document.getElementById('foto-perfil').src = img.src;
            alert("Avatar selecionado! Clique em salvar.");
        };
        selector.appendChild(img);
    }
}

// Função para trocar abas
window.showSection = (id) => {
    document.querySelectorAll('.profile-section').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}