import { buscarFilmes, criarCard } from './functions.js';

const App = {
    user: JSON.parse(localStorage.getItem('usuario')),
    indexCarrossel: 0,
    timerCarrossel: null,

    async init() {
    // 1. Tenta buscar o usuário no banco local se o 'this.user' estiver vazio
    if (!this.user) {
        const salvo = localStorage.getItem('usuario');
        if (salvo) {
            this.user = JSON.parse(salvo);
        }
    }

    // 2. Se MESMO ASSIM não tiver usuário, vai para o login
    if (!this.user) {
        return this.renderLogin();
    }

    // 3. AGORA SIM: Se chegou aqui, o usuário existe.
    // Atualiza o avatar ANTES de navegar para a home
    this.atualizarAvatarNaNav();

    this.vincularNavegacao();
    this.navegar('home');
},

    vincularNavegacao() {
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                btn.classList.add('active');
                this.navegar(btn.dataset.screen);
            };
        });
    },

    async navegar(tela) {
        const main = document.getElementById('main-content');
        main.innerHTML = '';
        if (this.timerCarrossel) clearInterval(this.timerCarrossel);

        if (tela === 'home') await this.renderHome();
        if (tela === 'busca') await this.renderBusca();
        if (tela === 'favoritos') await this.renderFavoritos();
        if (tela === 'perfil') this.renderPerfil();
        // Novas sub-telas de navegação
        if (tela === 'sub-perfil') this.renderSubPerfil();
        if (tela === 'sub-avatar') this.renderSubAvatar();
        if (tela === 'sub-conta') this.renderSubConta();
        if (tela === 'sub-preferencias') this.renderSubPreferencias();
        if (tela === 'sub-notificacoes') this.renderSubNotificacoes();
        if (tela === 'sub-privacidade') this.renderSubPrivacidade();
        if (tela === 'sub-ajuda') this.renderSubAjuda();
    },

    async renderHome() {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="carousel-container" id="hero-carousel">
                <button class="carousel-arrow arrow-left">❮</button>
                <button class="carousel-arrow arrow-right">❯</button>
                <div id="carousel-inner"></div>
                <div class="carousel-dots" id="carousel-dots"></div>
            </div>
            <div id="home-sections"></div>
        `;

        const sections = [
            { t: 'Recomendados para Você', e: '/movie/popular' },
            { t: 'Séries em Destaque', e: '/tv/popular' },
            { t: 'Ação e Aventura', e: '/discover/movie?with_genres=28' },
            { t: 'Comédia', e: '/discover/movie?with_genres=35' },
            { t: 'Terror', e: '/discover/movie?with_genres=27' },
            { t: 'Ficção Científica', e: '/discover/movie?with_genres=878' },
            { t: 'Continue Assistindo', e: 'LOCAL_CONTINUE' }
        ];

        const destaque = await buscarFilmes('/movie/now_playing');
        this.montarCarrossel(destaque.slice(0, 5));

        const container = document.getElementById('home-sections');
        for (const s of sections) {
            let dados;
            
            if (s.e === 'LOCAL_CONTINUE') {
                try {
                    const res = await fetch(`http://localhost:3000/api/continuar-assistindo/${this.user.email}`);
                    const temp = await res.json();
                    dados = temp.map(f => ({ 
                        id: f.tmdb_id, 
                        title: f.titulo, 
                        poster_path: f.poster_path 
                    }));
                } catch (e) { dados = []; }
            } else {
                dados = await buscarFilmes(s.e);
            }

            if (!dados || dados.length === 0) continue;

            const sectionId = `sec-${s.t.replace(/\s/g, '')}`;
            const html = `
                <div class="section-container">
                    <h2 class="section-title">${s.t}</h2>
                    <button class="list-arrow left" onclick="document.getElementById('${sectionId}').scrollBy({left: -500, behavior: 'smooth'})">❮</button>
                    <div class="movie-list" id="${sectionId}"></div>
                    <button class="list-arrow right" onclick="document.getElementById('${sectionId}').scrollBy({left: 500, behavior: 'smooth'})">❯</button>
                </div>
            `;
            container.insertAdjacentHTML('beforeend', html);
            
            const listDiv = document.getElementById(sectionId);
            
            dados.forEach(m => {
                const card = criarCard(m);
                card.onclick = async () => {
                    if (!m.overview) {
                        const detalhes = await fetch(`https://api.themoviedb.org/3/movie/${m.id}?api_key=2de315eb5fb88b6536c0eb39e96dce36&language=pt-BR`).then(r => r.json());
                        this.abrirModal(detalhes);
                    } else {
                        this.abrirModal(m);
                    }
                };
                listDiv.appendChild(card);
            });
        }
    },

    montarCarrossel(filmes) {
        const inner = document.getElementById('carousel-inner');
        const dotsCont = document.getElementById('carousel-dots');
        
        filmes.forEach((f, i) => {
            const slide = document.createElement('div');
            slide.className = `carousel-slide ${i === 0 ? 'active' : ''}`;
            slide.style.backgroundImage = `url(https://image.tmdb.org/t/p/original${f.backdrop_path})`;
            slide.innerHTML = `<div class="hero-info" style="padding:40px"><h1>${f.title}</h1></div>`;
            slide.onclick = () => this.abrirModal(f);
            inner.appendChild(slide);

            const dot = document.createElement('div');
            dot.className = `dot ${i === 0 ? 'active' : ''}`;
            dot.onclick = (e) => { e.stopPropagation(); this.mudarSlide(i); };
            dotsCont.appendChild(dot);
        });

        document.querySelector('.arrow-right').onclick = () => this.mudarSlide(this.indexCarrossel + 1);
        document.querySelector('.arrow-left').onclick = () => this.mudarSlide(this.indexCarrossel - 1);
        
        this.timerCarrossel = setInterval(() => this.mudarSlide(this.indexCarrossel + 1), 6000);
    },

    mudarSlide(n) {
        const slides = document.querySelectorAll('.carousel-slide');
        const dots = document.querySelectorAll('.dot');
        if (!slides.length) return;
        slides[this.indexCarrossel].classList.remove('active');
        dots[this.indexCarrossel].classList.remove('active');
        this.indexCarrossel = (n + slides.length) % slides.length;
        slides[this.indexCarrossel].classList.add('active');
        dots[this.indexCarrossel].classList.add('active');
    },

   async renderBusca() {
    const main = document.getElementById('main-content');
    this.tipoAtual = this.tipoAtual || 'movie';

    main.innerHTML = `
        <div id="sidebar-filtros" style="position:fixed; top:0; left:-250px; width:250px; height:100%; background:#141414; z-index:2000; transition:0.3s; padding:20px; box-shadow: 5px 0 15px rgba(0,0,0,0.5); border-right: 1px solid #333;">
            <span id="close-sidebar" style="position:absolute; top:20px; right:20px; color:white; font-size:24px; cursor:pointer; font-weight:bold;">✕</span>
            
            <h3 style="color:white; margin-bottom:30px; font-family: sans-serif; margin-top:10px;">Navegar</h3>
            <ul style="list-style:none; padding:0; display:flex; flex-direction:column; gap:25px;">
                <li class="type-filter" data-type="movie" style="color:white; cursor:pointer; font-size:18px; display:flex; align-items:center; gap:12px; transition: 0.2s;">🎬 Filmes</li>
                <li class="type-filter" data-type="tv" style="color:white; cursor:pointer; font-size:18px; display:flex; align-items:center; gap:12px; transition: 0.2s;">📺 Séries</li>
            </ul>
        </div>
        <div id="sidebar-overlay" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:1999;"></div>

        <div class="search-header">
            <div class="search-bar-wrapper" style="position:relative; display:flex; align-items:center; gap:10px;">
                <div id="open-sidebar" style="cursor:pointer; display:flex; flex-direction:column; gap:4px; padding:5px;">
                    <div style="width:20px; height:2px; background:white;"></div>
                    <div style="width:20px; height:2px; background:white;"></div>
                    <div style="width:20px; height:2px; background:white;"></div>
                </div>
                <div style="position:relative; flex:1; display:flex; align-items:center;">
                    <span>🔍</span>
                    <input type="text" id="search-input" placeholder="Buscar..." style="width:100%">
                    <span id="clear-search" style="position:absolute; right:15px; cursor:pointer; display:none; color:white; font-weight:bold;">✕</span>
                </div>
            </div>
            
            <div class="category-nav-wrapper" style="position:relative; display:flex; align-items:center; margin-top:15px;">
                <button class="nav-arrow left" id="scroll-left" style="background:none; border:none; color:white; cursor:pointer; padding:5px; font-size:1.2rem;">❮</button>
                
                <div class="category-filters" id="cat-scroll" style="display:flex; overflow-x:auto; scroll-behavior:smooth; gap:10px; padding:5px 0; flex: 1; scrollbar-width: none;">
                    <style>#cat-scroll::-webkit-scrollbar { display: none; }</style>
                    <button class="cat-btn active" data-genre="">Todos</button>
                    <button class="cat-btn" data-genre="28,10759">Ação</button>
                    <button class="cat-btn" data-genre="12,10759">Aventura</button>
                    <button class="cat-btn" data-genre="16,16">Animação</button>
                    <button class="cat-btn" data-genre="35,35">Comédia</button>
                    <button class="cat-btn" data-genre="18,18">Drama</button>
                    <button class="cat-btn" data-genre="27,9648">Terror</button>
                    <button class="cat-btn" data-genre="878,10765">Ficção</button>
                    <button class="cat-btn" data-genre="10749,10749">Romance</button>
                    <button class="cat-btn" data-genre="37,37">Faroeste</button>
                    <button class="cat-btn" data-genre="9648,9648">Mistério</button>
                    <button class="cat-btn" data-genre="14,10765">Fantasia</button>
                    <button class="cat-btn" data-genre="99,99">Documentário</button>
                </div>

                <button class="nav-arrow right" id="scroll-right" style="background:none; border:none; color:white; cursor:pointer; padding:5px; font-size:1.2rem;">❯</button>
            </div>

            <div style="width:100%; height:2px; background:#333; margin-top:5px; position:relative; border-radius:2px; overflow:hidden;">
                <div id="scroll-indicator" style="width:20%; height:100%; background:#888; border-radius:2px; transition: 0.1s; margin-left: 0%;"></div>
            </div>
            <p id="search-count" style="margin-top:15px; color:gray"></p>
        </div>
        <div class="movie-list" id="search-results" style="flex-wrap:wrap; padding:20px; justify-content:center"></div>
    `;

    const sidebar = document.getElementById('sidebar-filtros');
    const overlay = document.getElementById('sidebar-overlay');
    const btnOpen = document.getElementById('open-sidebar');
    const btnClose = document.getElementById('close-sidebar');

    const toggleSidebar = (open) => {
        sidebar.style.left = open ? '0px' : '-250px';
        overlay.style.display = open ? 'block' : 'none';
    };

    btnOpen.onclick = () => toggleSidebar(true);
    btnClose.onclick = () => toggleSidebar(false);
    overlay.onclick = () => toggleSidebar(false);

    document.querySelectorAll('.type-filter').forEach(li => {
        li.onclick = async () => {
            this.tipoAtual = li.dataset.type;
            toggleSidebar(false);
            document.querySelector('.cat-btn[data-genre=""]').click();
        };
        li.onmouseover = () => li.style.color = '#7d41ff';
        li.onmouseout = () => li.style.color = 'white';
    });

    const scrollCont = document.getElementById('cat-scroll');
    const indicator = document.getElementById('scroll-indicator');
    document.getElementById('scroll-left').onclick = () => scrollCont.scrollBy({ left: -200, behavior: 'smooth' });
    document.getElementById('scroll-right').onclick = () => scrollCont.scrollBy({ left: 200, behavior: 'smooth' });

    scrollCont.onscroll = () => {
        const totalScroll = scrollCont.scrollWidth - scrollCont.clientWidth;
        if (totalScroll > 0) {
            const progresso = (scrollCont.scrollLeft / totalScroll) * 80; 
            indicator.style.marginLeft = `${progresso}%`;
        }
    };

    const input = document.getElementById('search-input');
    const btnLimpar = document.getElementById('clear-search');
    
    const carregarMuitosFilmes = async (endpointBase, qtdPaginas = 3) => {
        let todosFilmes = [];
        const resultsCont = document.getElementById('search-results');
        resultsCont.innerHTML = '<p style="color:white; text-align:center; width:100%;">Carregando...</p>';
        try {
            for (let i = 1; i <= qtdPaginas; i++) {
                const conector = endpointBase.includes('?') ? '&' : '?';
                const res = await buscarFilmes(`${endpointBase}${conector}page=${i}`);
                if(res) todosFilmes = [...todosFilmes, ...res];
            }
            this.mostrarResultados(todosFilmes);
        } catch (err) { console.error(err); }
    };

    btnLimpar.onclick = () => {
        input.value = '';
        btnLimpar.style.display = 'none';
        document.querySelector('.cat-btn[data-genre=""]').click();
    };

    input.oninput = async () => {
        btnLimpar.style.display = input.value.length > 0 ? 'block' : 'none';
        if (input.value.length > 2) {
            document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
            const res = await buscarFilmes(`/search/${this.tipoAtual}?query=${input.value}`);
            if (res && res.length > 0) {
                this.mostrarResultados(res);
            } else {
                carregarMuitosFilmes(`/search/${this.tipoAtual}?query=${input.value}`, 1);
            }
        } else if (input.value.length === 0) {
            document.querySelector('.cat-btn[data-genre=""]').click();
        }
    };

    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.onclick = async () => {
            document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            if(input.value !== "") {
                input.value = "";
                btnLimpar.style.display = 'none';
            }
            const genres = btn.dataset.genre.split(',');
            let genreId = (this.tipoAtual === 'movie') ? genres[0] : (genres[1] || genres[0]);
            const endpoint = genreId ? `/discover/${this.tipoAtual}?with_genres=${genreId}` : `/${this.tipoAtual}/popular`;
            await carregarMuitosFilmes(endpoint, genreId ? 5 : 30);
        };
    });

    await carregarMuitosFilmes(`/${this.tipoAtual}/popular`, 30);
},

    mostrarResultados(filmes) {
        const cont = document.getElementById('search-results');
        const count = document.getElementById('search-count');
        cont.innerHTML = '';
        count.innerText = `${filmes.length} Filmes carregados no catálogo`;
        filmes.forEach(f => {
            const card = criarCard(f);
            card.onclick = () => this.abrirModal(f);
            cont.appendChild(card);
        });
    },

    async abrirModal(movie) {
        const modal = document.getElementById('modal-detalhes');
        const content = document.getElementById('modal-body');
        const tipo = movie.title ? 'movie' : 'tv';
        
        const apiKey = '2de315eb5fb88b6536c0eb39e96dce36';
        const urlDetalhes = `https://api.themoviedb.org/3/${tipo}/${movie.id}?api_key=${apiKey}&language=pt-BR&append_to_response=release_dates,content_ratings`;
        
        const detalhes = await fetch(urlDetalhes).then(r => r.json());

        const ano = detalhes.release_date ? detalhes.release_date.split('-')[0] : (detalhes.first_air_date ? detalhes.first_air_date.split('-')[0] : 'N/A');
        const nota = detalhes.vote_average ? detalhes.vote_average.toFixed(1) : '0';
        const duracao = detalhes.runtime ? `${detalhes.runtime} min` : (detalhes.episode_run_time ? `${detalhes.episode_run_time[0]} min` : '');
        const categorias = detalhes.genres ? detalhes.genres.map(g => g.name).join(', ') : '';

        // Lógica para definir a etiqueta de tipo
        const isDoc = detalhes.genres && detalhes.genres.some(g => g.id === 99);
        let etiqueta = movie.title ? 'FILME' : 'SÉRIE';
        if (isDoc) etiqueta = 'DOCUMENTÁRIO';

        // Cor da etiqueta
        const corEtiqueta = isDoc ? '#00bcd4' : (movie.title ? '#e50914' : '#7d41ff');

        let classificacao = 'L';
        if (tipo === 'movie') {
            const rb = detalhes.release_dates.results.find(r => r.iso_3166_1 === 'BR');
            classificacao = rb ? rb.release_dates[0].certification : 'N/A';
        } else {
            const rb = detalhes.content_ratings.results.find(r => r.iso_3166_1 === 'BR');
            classificacao = rb ? rb.rating : 'N/A';
        }

        const checkRes = await fetch(`http://localhost:3000/api/favoritos/${this.user.email}`);
        const favoritosAtuais = await checkRes.json();
        const isFavorito = favoritosAtuais.some(f => f.tmdb_id === movie.id);

        const resVideo = await fetch(`https://api.themoviedb.org/3/${tipo}/${movie.id}/videos?api_key=${apiKey}&language=pt-BR`);
        const videoData = await resVideo.json();
        const trailer = videoData.results.find(v => v.type === 'Trailer') || videoData.results[0];

        content.innerHTML = `
            <span class="close-modal" id="close-modal-btn">&times;</span>
            <img src="https://image.tmdb.org/t/p/w500${movie.poster_path}" class="mini-banner">
            <div class="modal-info">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                    <span style="background:${corEtiqueta}; color:white; padding:2px 8px; border-radius:3px; font-size:0.7rem; font-weight:bold;">
                        ${etiqueta}
                    </span>
                    <h1 style="margin:0;">${detalhes.title || detalhes.name}</h1>
                </div>
                
                <div class="movie-meta" style="display:flex; gap:15px; align-items:center; margin: 10px 0; color:#ccc; font-size:0.9rem;">
                    <span style="color:#46d369; font-weight:bold;">${nota} Pontos</span>
                    <span>${ano}</span>
                    <span style="border:1px solid #666; padding:0 5px; border-radius:3px;">${classificacao || 'L'}</span>
                    <span>${duracao}</span>
                </div>

                <p style="color:#aaa; font-size:0.85rem; margin-bottom:10px;"><strong>Categorias:</strong> ${categorias}</p>

                <p class="modal-overview">${detalhes.overview || 'Sinopse não disponível.'}</p>
                
                <div class="btn-row">
                    <button class="modal-btn btn-watch" id="play-btn">▶ Assistir Agora</button>
                    <button class="modal-btn ${isFavorito ? 'btn-fav-remove' : 'btn-fav-add'}" id="fav-toggle-btn">
                        ${isFavorito ? '✕ Remover' : '❤ Lista'}
                    </button>
                </div>
            </div>
        `;

        modal.style.display = 'flex';

        document.getElementById('close-modal-btn').onclick = () => {
            modal.style.display = 'none';
            content.innerHTML = ''; 
        };

        document.getElementById('play-btn').onclick = () => {
             this.iniciarVideo(detalhes, trailer);
        };

        document.getElementById('fav-toggle-btn').onclick = async () => {
            if (isFavorito) {
                await this.removerFavorito(movie.id);
            } else {
                await this.salvarFavorito(movie);
            }
            this.abrirModal(movie);
        };
    },

    iniciarVideo(detalhes, trailer) {
    // 1. Salva no histórico (localStorage e Servidor)
    this.adicionarAoHistorico(detalhes);

    const modal = document.getElementById('modal-detalhes');
    const content = document.getElementById('modal-body');
    
    // Sincroniza com a API de "continuar-assistindo"
    fetch('http://localhost:3000/api/continuar-assistindo', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            email: this.user.email,
            id: detalhes.id, 
            title: detalhes.title || detalhes.name,
            poster_path: detalhes.poster_path
        })
    }).catch(err => console.error("Erro ao salvar histórico:", err));

    if (trailer && trailer.key) {
        // Exibe o player
        content.innerHTML = `
            <span class="close-modal" id="close-player-btn" style="z-index:100">&times;</span>
            <iframe 
                src="https://www.youtube.com/embed/${trailer.key}?autoplay=1" 
                frameborder="0" 
                allow="autoplay; encrypted-media" 
                allowfullscreen 
                style="width:100%; height:100%; border-radius:8px;">
            </iframe>
        `;
        
        // LÓGICA DE FECHAMENTO (Ajustada para atualizar a Home)
        document.getElementById('close-player-btn').onclick = () => {
            modal.style.display = 'none';
            content.innerHTML = '';
            
            // ATUALIZAÇÃO AUTOMÁTICA: 
            // Chama a renderização da Home para que o novo filme apareça no topo da lista
            if (typeof this.renderHome === 'function') {
                this.renderHome();
            }
        };
    } else {
        alert("Vídeo indisponível para este título no momento.");
    }
},

    async salvarFavorito(movie) {
        await fetch('http://localhost:3000/api/favoritos', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                email: this.user.email,
                id: movie.id,
                title: movie.title || movie.name,
                poster_path: movie.poster_path
            })
        });
    },

    async removerFavorito(tmdbId) {
        await fetch(`http://localhost:3000/api/favoritos/${this.user.email}/${tmdbId}`, {
            method: 'DELETE'
        });
    },

    async renderFavoritos() {
        const main = document.getElementById('main-content');
        
        main.innerHTML = `
            <div class="favoritos-header" style="padding: 20px 4%; display: flex; align-items: baseline; gap: 15px;">
                <h2 style="color: #fff; font-size: 2rem; margin: 0;">Minha Lista</h2>
                <span id="fav-count" style="color: #aaa; font-size: 1.1rem;"></span>
            </div>
            <div class="movie-list" id="lista-fav" style="
                display: grid; 
                grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); 
                gap: 20px; 
                padding: 0 4% 40px;
                justify-content: start;
            "></div>
        `;

        try {
            const res = await fetch(`http://localhost:3000/api/favoritos/${this.user.email}`);
            const favs = await res.json();
            
            const container = document.getElementById('lista-fav');
            const countSpan = document.getElementById('fav-count');
            
            countSpan.innerText = `${favs.length} títulos`;

            if (favs.length === 0) {
                container.innerHTML = `
                    <div style="grid-column: 1/-1; text-align: center; padding: 100px; color: #666;">
                        <p style="font-size: 50px; margin-bottom: 10px;">❤️</p>
                        <p>Você ainda não adicionou filmes à sua lista.</p>
                    </div>`;
                return;
            }

            favs.forEach(f => {
                const m = { id: f.tmdb_id, title: f.titulo, poster_path: f.poster_path };
                const card = criarCard(m);
                card.style.transition = "transform 0.3s ease";
                card.onclick = () => this.abrirModal(m);
                container.appendChild(card);
            });
        } catch (err) {
            console.error("Erro ao carregar favoritos:", err);
        }
    },

    renderPerfil() {
        const { nome, email, foto } = this.user;

        document.getElementById('main-content').innerHTML = `
            <div class="profile-screen" style="padding: 40px 20px; color: white; max-width: 500px; margin: 0 auto;">
                <h1 style="font-size: 2.5rem; font-weight: bold; margin-bottom: 40px;">Configurações</h1>
                
                <div class="settings-list" style="
                    background: rgba(255,255,255,0.05); 
                    border: 1px solid #333; 
                    border-radius: 15px; 
                    padding: 10px 0;
                ">
                    <div class="settings-item" id="btn-sub-perfil" style="padding: 15px 20px; display: flex; align-items: center; gap: 15px; cursor: pointer;">
                        <span style="font-size: 1.2rem; width: 25px; text-align: center;">👤</span>
                        <span style="font-size: 1.1rem; font-weight: 500;">Perfil</span>
                    </div>
                    
                    <div class="settings-item" id="btn-sub-conta" style="padding: 15px 20px; display: flex; align-items: center; gap: 15px; cursor: pointer;">
                        <span style="font-size: 1.2rem; width: 25px; text-align: center;">🔒</span>
                        <span style="font-size: 1.1rem; font-weight: 500;">Conta</span>
                    </div>

                    <div class="settings-item" id="btn-sub-preferencias" style="padding: 15px 20px; display: flex; align-items: center; gap: 15px; cursor: pointer;">
                        <span style="font-size: 1.2rem; width: 25px; text-align: center;">📺</span>
                        <span style="font-size: 1.1rem; font-weight: 500;">Preferências</span>
                    </div>

                    <div class="settings-item" id="btn-sub-notificacoes" style="padding: 15px 20px; display: flex; align-items: center; gap: 15px; cursor: pointer;">
                        <span style="font-size: 1.2rem; width: 25px; text-align: center;">🔔</span>
                        <span style="font-size: 1.1rem; font-weight: 500;">Notificações</span>
                    </div>

                    <div class="settings-item" id="btn-sub-privacidade" style="padding: 15px 20px; display: flex; align-items: center; gap: 15px; cursor: pointer;">
                        <span style="font-size: 1.2rem; width: 25px; text-align: center;">🛡️</span>
                        <span style="font-size: 1.1rem; font-weight: 500;">Privacidade</span>
                    </div>

                    <div class="settings-item" id="btn-sub-ajuda" style="padding: 15px 20px; display: flex; align-items: center; gap: 15px; cursor: pointer;">
                        <span style="font-size: 1.2rem; width: 25px; text-align: center;">❓</span>
                        <span style="font-size: 1.1rem; font-weight: 500;">Ajuda</span>
                    </div>

                    <div class="settings-item" onclick="localStorage.clear(); location.reload();" style="padding: 15px 20px; display: flex; align-items: center; gap: 15px; cursor: pointer;">
                        <span style="font-size: 1.2rem; width: 25px; text-align: center; color: #ff3b3b;">↪️</span>
                        <span style="font-size: 1.1rem; font-weight: 500; color: #ff3b3b;">Sair</span>
                    </div>
                </div>

                <style>
                    .settings-item { transition: background 0.2s; }
                    .settings-item:hover { background: rgba(255,255,255,0.1); }
                </style>
            </div>
        `;

        // Vincula os cliques para navegar para as novas sub-telas
        document.getElementById('btn-sub-perfil').onclick = () => this.navegar('sub-perfil');
        document.getElementById('btn-sub-conta').onclick = () => this.navegar('sub-conta');
        document.getElementById('btn-sub-preferencias').onclick = () => this.navegar('sub-preferencias');
        document.getElementById('btn-sub-notificacoes').onclick = () => this.navegar('sub-notificacoes');
        document.getElementById('btn-sub-privacidade').onclick = () => this.navegar('sub-privacidade');
        document.getElementById('btn-sub-ajuda').onclick = () => this.navegar('sub-ajuda');
    },

    // --- SUB-TELAS DE CONFIGURAÇÕES (BOTÃO VOLTAR ATIVADO) ---

    renderSubPerfil() {
        // Puxamos a senha real do objeto user
        const { nome, email, foto, senha } = this.user;

        document.getElementById('main-content').innerHTML = `
            <div style="padding: 20px; color: white; position: relative; max-width: 500px; margin: 0 auto;">
                <span id="voltar-perfil" style="position: absolute; top: 20px; left: 20px; cursor: pointer; font-size: 1.5rem; padding: 10px;">❮</span>
                <h1 style="text-align: center; margin-bottom: 30px;">Perfil</h1>
                
                <div style="text-align: center; margin-bottom: 30px; position: relative; display: inline-block; width: 100%;">
                    <div id="container-avatar-perfil" style="margin: 0 auto; display: flex; justify-content: center;">
                        ${foto || `
                            <div style="width: 120px; height: 120px; border-radius: 50%; background: #333; display: flex; align-items: center; justify-content: center; overflow: hidden; border: 3px solid #7d41ff;">
                                <span style="font-size: 50px; color: #666;">👤</span>
                            </div>
                        `}
                    </div>
                    <span id="btn-mudar-avatar" style="position: absolute; bottom: 0; left: 55%; background: #7d41ff; color: white; width: 35px; height: 35px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 1.2rem; z-index: 10;">✎</span>
                </div>

                <h2 style="text-align: center; margin-bottom: 30px; font-size: 1.8rem;">${nome || 'Usuário'}</h2>

                <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 25px;">
                    <div style="margin-bottom: 15px;">
                        <label style="color: #aaa; font-size: 0.9rem; display: block; margin-bottom: 5px;">E-mail</label>
                        <input type="text" value="${email}" disabled style="width: 100%; padding: 10px; background: rgba(0,0,0,0.3); border: none; border-radius: 5px; color: #fff;">
                    </div>
                    
                    <div style="position: relative;">
                        <label style="color: #aaa; font-size: 0.9rem; display: block; margin-bottom: 5px;">Senha</label>
                        <input type="password" id="input-senha-perfil" value="${senha || '********'}" disabled 
                               style="width: 100%; padding: 10px; padding-right: 40px; background: rgba(0,0,0,0.3); border: none; border-radius: 5px; color: #fff;">
                        
                        <span id="toggle-senha-perfil" style="position: absolute; right: 10px; bottom: 8px; cursor: pointer; color: #7d41ff; font-size: 1.2rem;">👁️</span>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('voltar-perfil').onclick = () => this.renderPerfil();
        document.getElementById('btn-mudar-avatar').onclick = () => this.navegar('sub-avatar');

        const btnToggle = document.getElementById('toggle-senha-perfil');
        const inputSenha = document.getElementById('input-senha-perfil');

        btnToggle.onclick = () => {
            if (inputSenha.type === "password") {
                inputSenha.type = "text";
                btnToggle.innerText = "🔒";
            } else {
                inputSenha.type = "password";
                btnToggle.innerText = "👁️";
            }
        };
    },

    renderSubAvatar() {
    // MANTIDO: Lista de caminhos locais
    const avatares = [
        'img/buzz.png', 'img/marquinhos.png', 'img/mike.png',
        'img/minion.png', 'img/pocoyo.png', 'img/pou.png',
        'img/sherek.png', 'img/sid.png', 'img/gato.png'
    ];

    // MANTIDO: Lista de 9 cores vibrantes
    const coresFundo = [
        '#FF5733', // Buzz
        '#E50914', // Marquinhos
        '#33FF57', // Mike
        '#FFC300', // Minion
        '#3357FF', // Pocoyo
        '#8E44AD', // Pou
        '#27AE60', // Shrek
        '#D35400', // Sid
        '#2980B9'  // Thomas
    ];

    document.getElementById('main-content').innerHTML = `
        <div style="padding: 20px; color: white; position: relative;">
            <span id="voltar-avatar" style="position: absolute; top: 20px; left: 20px; cursor: pointer; font-size: 1.5rem; padding: 10px;">❮</span>
            <h1 style="text-align: center; margin-bottom: 30px; font-size: 2.5rem; font-weight: bold;">Avatar</h1>
            
            <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 20px; max-width: 500px; margin: 0 auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; justify-items: center;">
                ${avatares.map((url, index) => {
                    const cor = coresFundo[index] || '#333';
                    const isThomas = url.includes('thomas.png');

                    let imgStyle = `
                        width: 100px; 
                        height: 100px; 
                        border-radius: 50%; 
                        cursor: pointer; 
                        border: 4px solid transparent; 
                        transition: 0.3s; 
                        background-color: ${cor}; 
                        padding: 5px;
                    `;

                    if (isThomas) {
                        imgStyle += `object-fit: contain; min-width: 90px; min-height: 90px;`;
                    } else {
                        imgStyle += `object-fit: cover;`;
                    }
                    
                    return `<img src="${url}" class="avatar-option" data-url="${url}" data-color="${cor}" style="${imgStyle}">`;
                }).join('')}
            </div>
            <style>
                .avatar-option:hover { border-color: #fff; transform: scale(1.1); }
                .avatar-option.selected { border-color: #46d369; }
            </style>
        </div>
    `;

    document.getElementById('voltar-avatar').onclick = () => this.renderSubPerfil();

    const listaAvatares = document.querySelectorAll('.avatar-option');
    listaAvatares.forEach(img => {
        img.onclick = async () => {
            const urlImagem = img.dataset.url;
            const corFundo = img.dataset.color;
            const isThomas = urlImagem.includes('thomas.png');

            const htmlAvatarFinal = `
                <div style="
                    width: 120px; 
                    height: 120px; 
                    border-radius: 50%; 
                    background-color: ${corFundo}; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                    overflow: hidden; 
                    border: 3px solid #7d41ff;
                    padding: 5px;
                ">
                    <img src="${urlImagem}" style="
                        width: 100%; 
                        height: 100%; 
                        border-radius: 50%;
                        ${isThomas ? 'object-fit: contain; min-width: 110px;' : 'object-fit: cover;'}
                    ">
                </div>
            `;

            try {
                // 1. Envia para o servidor (Também mandando a cor se seu banco aceitar, senão apenas a foto)
                await fetch('http://localhost:3000/api/usuario', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                        email: this.user.email,
                        foto: htmlAvatarFinal,
                        cor: corFundo // AQUI: Envia a cor para o banco também
                    })
                });

                // 2. Atualiza o objeto na memória e no localStorage
                this.user.foto = htmlAvatarFinal;
                this.user.cor = corFundo; // AQUI: Crucial para a Nav saber a cor
                localStorage.setItem('usuario', JSON.stringify(this.user));

                // 3. AQUI: Chama a função para atualizar a barra de baixo INSTANTANEAMENTE
                this.atualizarAvatarNaNav(urlImagem, corFundo);

                listaAvatares.forEach(a => a.classList.remove('selected'));
                img.classList.add('selected');
                
                alert("Foto de perfil atualizada!");
                this.renderSubPerfil();

            } catch (error) {
                console.error("Erro ao mudar avatar:", error);
                alert("Erro ao conectar com o servidor.");
            }
        };
    });
},

    renderSubConta() {
        const { email, senha } = this.user;

        document.getElementById('main-content').innerHTML = `
            <div style="padding: 20px; color: white; position: relative; max-width: 500px; margin: 0 auto;">
                <span id="voltar-conta" style="position: absolute; top: 20px; left: 20px; cursor: pointer; font-size: 1.5rem; padding: 10px;">❮</span>
                
                <h1 style="text-align: center; margin-bottom: 30px;">Segurança</h1>
                
                <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 25px;">
                    <h3 style="margin-bottom: 20px; color: #ffffff; font-size: 1.1rem;">Alterar Senha</h3>
                    
                    <div style="margin-bottom: 20px; position: relative;">
                        <label style="color: #aaa; font-size: 0.9rem; display: block; margin-bottom: 5px;">Senha Atual</label>
                        <input type="password" id="senha-atual" placeholder="Digite a senha antiga" 
                               style="width: 100%; padding: 12px; padding-right: 40px; background: rgba(0,0,0,0.3); border: 1px solid #444; border-radius: 8px; color: #fff; outline: none;">
                        <span id="toggle-atual" style="position: absolute; right: 12px; bottom: 10px; cursor: pointer; color: #7d41ff;">👁️</span>
                    </div>

                    <div style="margin-bottom: 25px; position: relative;">
                        <label style="color: #aaa; font-size: 0.9rem; display: block; margin-bottom: 5px;">Nova Senha</label>
                        <input type="password" id="nova-senha" placeholder="Digite a nova senha" 
                               style="width: 100%; padding: 12px; padding-right: 40px; background: rgba(0,0,0,0.3); border: 1px solid #444; border-radius: 8px; color: #fff; outline: none;">
                        <span id="toggle-nova" style="position: absolute; right: 12px; bottom: 10px; cursor: pointer; color: #7d41ff;">👁️</span>
                    </div>

                    <button id="btn-atualizar-senha" style="width: 100%; padding: 15px; background: #e50914; border: none; border-radius: 8px; color: white; font-weight: bold; cursor: pointer; transition: 0.3s;">
                        Confirmar Alteração
                    </button>
                </div>
            </div>
        `;

        // --- LÓGICA DE VOLTAR ---
        document.getElementById('voltar-conta').onclick = () => this.renderPerfil();

        // --- LÓGICA DE MOSTRAR SENHA (OLHINHO) ---
        const setupToggle = (idBtn, idInput) => {
            const btn = document.getElementById(idBtn);
            const input = document.getElementById(idInput);
            btn.onclick = () => {
                const isPass = input.type === "password";
                input.type = isPass ? "text" : "password";
                btn.innerText = isPass ? "🔒" : "👁️";
            };
        };
        setupToggle('toggle-atual', 'senha-atual');
        setupToggle('toggle-nova', 'nova-senha');

        // --- LÓGICA DE SALVAMENTO ---
        document.getElementById('btn-atualizar-senha').onclick = async () => {
            const senhaDigitadaAtual = document.getElementById('senha-atual').value;
            const novaSenhaDigitada = document.getElementById('nova-senha').value;

            // 1. Validação básica
            if (!senhaDigitadaAtual || !novaSenhaDigitada) {
                return alert("Preencha os dois campos para continuar.");
            }

            // 2. Verifica se a senha atual está correta (comparando com o que está no objeto user)
            if (senhaDigitadaAtual !== senha) {
                return alert("A senha atual está incorreta!");
            }

            // 3. Verifica se a nova senha é igual à antiga (opcional, mas boa prática)
            if (novaSenhaDigitada === senhaDigitadaAtual) {
                return alert("A nova senha não pode ser igual à antiga.");
            }

            try {
                // 4. Envia para o servidor
                const response = await fetch('http://192.168.1.15:3000/api/usuario', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: email,
                        senha: novaSenhaDigitada // Atualizando o campo senha
                    })
                });

                if (response.ok) {
                    // 5. Atualiza o estado local e o storage
                    this.user.senha = novaSenhaDigitada;
                    localStorage.setItem('usuario', JSON.stringify(this.user));
                    
                    alert("Senha alterada com sucesso!");
                    this.renderSubPerfil(); // Volta para o perfil para ver a alteração
                } else {
                    alert("Erro ao atualizar no servidor.");
                }
            } catch (error) {
                console.error("Erro:", error);
                alert("Erro de conexão com o servidor.");
            }
        };
    },

    renderSubPreferencias() {
        // Objeto de traduções para que ESTA interface também mude
        const traduções = {
            'pt-br': { titulo: 'Preferências', labelLang: 'Idioma', labelQual: 'Qualidade de Vídeo', btn: 'Salvar Alterações', msg: 'Preferências salvas! Recarregando...' },
            'en': { titulo: 'Preferences', labelLang: 'Language', labelQual: 'Video Quality', btn: 'Save Changes', msg: 'Preferences saved! Reloading...' },
            'es': { titulo: 'Preferencias', labelLang: 'Idioma', labelQual: 'Calidad de Video', btn: 'Guardar Cambios', msg: '¡Preferencias guardadas! Recargando...' }
        };

        const idiomaAtual = this.user.idioma || 'pt-br';
        const t = traduções[idiomaAtual] || traduções['pt-br'];
        const qualidadeAtual = this.user.qualidade || 'auto';

        document.getElementById('main-content').innerHTML = `
            <div style="padding: 20px; color: white; position: relative; max-width: 500px; margin: 0 auto;">
                <span id="voltar-pref" style="position: absolute; top: 20px; left: 20px; cursor: pointer; font-size: 1.5rem; padding: 10px;">❮</span>
                
                <h1 style="text-align: center; margin-bottom: 30px;">${t.titulo}</h1>
                
                <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 25px;">
                    
                    <div style="margin-bottom: 25px;">
                        <label style="color: #aaa; font-size: 0.9rem; display: block; margin-bottom: 10px;">${t.labelLang}</label>
                        <select id="select-idioma" style="width: 100%; padding: 12px; background: #222; border: 1px solid #444; border-radius: 8px; color: #fff; outline: none; cursor: pointer;">
                            <option value="pt-br" ${idiomaAtual === 'pt-br' ? 'selected' : ''}>Português (Brasil)</option>
                            <option value="en" ${idiomaAtual === 'en' ? 'selected' : ''}>English (US)</option>
                            <option value="es" ${idiomaAtual === 'es' ? 'selected' : ''}>Español</option>
                        </select>
                    </div>

                    <div style="margin-bottom: 25px;">
                        <label style="color: #aaa; font-size: 0.9rem; display: block; margin-bottom: 15px;">${t.labelQual}</label>
                        
                        <div style="display: flex; flex-direction: column; gap: 15px;">
                            ${[
                                { id: 'auto', label: 'Automático' },
                                { id: '480p', label: 'Baixa (480p)' },
                                { id: '720p', label: 'Média (720p)' },
                                { id: '1080p', label: 'Alta (1080p)' },
                                { id: '4k', label: 'Ultra (4K)' }
                            ].map(q => `
                                <div style="display: flex; align-items: center; cursor: pointer;" onclick="document.getElementById('q-${q.id}').click()">
                                    <input type="radio" name="qualidade" id="q-${q.id}" value="${q.id}" 
                                           ${qualidadeAtual === q.id ? 'checked' : ''} 
                                           style="margin-right: 15px; accent-color: #e50914; width: 18px; height: 18px;">
                                    <label style="cursor: pointer;">${q.label}</label>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                </div>

                <button id="btn-salvar-pref" style="width: 100%; margin-top: 30px; padding: 15px; background: #e50914; border: none; border-radius: 8px; color: white; font-weight: bold; cursor: pointer;">
                    ${t.btn}
                </button>
            </div>
        `;

        document.getElementById('voltar-pref').onclick = () => this.renderPerfil();

        document.getElementById('btn-salvar-pref').onclick = async () => {
            const novoIdioma = document.getElementById('select-idioma').value;
            const novaQualidade = document.querySelector('input[name="qualidade"]:checked').value;

            try {
                const response = await fetch('http://localhost:3000/api/usuario', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: this.user.email,
                        idioma: novoIdioma,
                        qualidade: novaQualidade
                    })
                });

                if (response.ok) {
                    this.user.idioma = novoIdioma;
                    this.user.qualidade = novaQualidade;
                    localStorage.setItem('usuario', JSON.stringify(this.user));
                    
                    alert(traduções[novoIdioma].msg);
                    
                    // RECARREGA O SISTEMA INTEIRO PARA APLICAR O IDIOMA
                    window.location.reload(); 
                } else {
                    alert("Erro ao salvar preferências.");
                }
            } catch (error) {
                console.error("Erro:", error);
                alert("Erro de conexão.");
            }
        };
    },

    renderSubNotificacoes() {
        // Puxamos as preferências de notificação ou definimos como 'true' (ligado) por padrão
        const notas = this.user.notificacoes || { email: true, navegador: true, lancamentos: true };

        document.getElementById('main-content').innerHTML = `
            <style>
                /* Estilo do Toggle (Botão Deslizante) */
                .switch {
                    position: relative;
                    display: inline-block;
                    width: 50px;
                    height: 26px;
                }
                .switch input { opacity: 0; width: 0; height: 0; }
                .slider {
                    position: absolute;
                    cursor: pointer;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background-color: #333;
                    transition: .4s;
                    border-radius: 34px;
                }
                .slider:before {
                    position: absolute;
                    content: "";
                    height: 18px; width: 18px;
                    left: 4px; bottom: 4px;
                    background-color: #ccc;
                    transition: .4s;
                    border-radius: 50%;
                }
                input:checked + .slider { background-color: #e50914; }
                input:checked + .slider:before { transform: translateX(24px); background-color: white; }
            </style>

            <div style="padding: 20px; color: white; position: relative; max-width: 500px; margin: 0 auto;">
                <span id="voltar-notif" style="position: absolute; top: 20px; left: 20px; cursor: pointer; font-size: 1.5rem; padding: 10px;">❮</span>
                
                <h1 style="text-align: center; margin-bottom: 30px;">Notificações</h1>
                
                <div style="display: flex; flex-direction: column; gap: 20px;">
                    
                    <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 20px; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong style="display: block; font-size: 1.1rem;">Notificações por Email</strong>
                            <span style="color: #888; font-size: 0.85rem;">Receber atualizações e novidades por email</span>
                        </div>
                        <label class="switch">
                            <input type="checkbox" id="notif-email" ${notas.email ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>

                    <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 20px; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong style="display: block; font-size: 1.1rem;">Notificações no Navegador</strong>
                            <span style="color: #888; font-size: 0.85rem;">Receber notificações no navegador</span>
                        </div>
                        <label class="switch">
                            <input type="checkbox" id="notif-nav" ${notas.navegador ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>

                    <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 20px; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong style="display: block; font-size: 1.1rem;">Novos Lançamentos</strong>
                            <span style="color: #888; font-size: 0.85rem;">Ser notificado sobre novos filmes e séries</span>
                        </div>
                        <label class="switch">
                            <input type="checkbox" id="notif-lan" ${notas.lancamentos ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>

                </div>

                <button id="btn-salvar-notif" style="width: 100%; margin-top: 30px; padding: 15px; background: #e50914; border: none; border-radius: 8px; color: white; font-weight: bold; cursor: pointer;">
                    Salvar Alterações
                </button>
            </div>
        `;

        document.getElementById('voltar-notif').onclick = () => this.renderPerfil();

        document.getElementById('btn-salvar-notif').onclick = async () => {
            const novasNotas = {
                email: document.getElementById('notif-email').checked,
                navegador: document.getElementById('notif-nav').checked,
                lancamentos: document.getElementById('notif-lan').checked
            };

            try {
                // ALTERAÇÃO: Solicita permissão se o navegador for marcado
                if (novasNotas.navegador && Notification.permission !== "granted") {
                    await Notification.requestPermission();
                }

                const response = await fetch('http://localhost:3000/api/usuario', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: this.user.email,
                        notificacoes: novasNotas
                    })
                });

                if (response.ok) {
                    this.user.notificacoes = novasNotas;
                    localStorage.setItem('usuario', JSON.stringify(this.user));
                    
                    // ALTERAÇÃO: Dispara notificação de teste se estiver ativo
                    if (novasNotas.navegador && Notification.permission === "granted") {
                        new Notification("Preferências Salvas", {
                            body: "Você receberá notificações de novos lançamentos!",
                            icon: "https://cdn-icons-png.flaticon.com/512/705/705062.png"
                        });
                    }

                    alert("Configurações de notificação salvas!");
                    this.renderPerfil();
                } else {
                    alert("Erro ao salvar no servidor.");
                }
            } catch (error) {
                console.error("Erro:", error);
                alert("Erro de conexão.");
            }
        };
    },

    renderSubPrivacidade() {
    if (!this.user.historico) this.user.historico = [];

    // Lógica para detectar o dispositivo atual
    const ua = navigator.userAgent;
    let dispositivo = "Dispositivo Desconhecido";
    let icone = "📱";

    if (/Windows/i.test(ua)) { dispositivo = "Windows"; icone = "💻"; }
    else if (/Mac/i.test(ua)) { dispositivo = "Mac"; icone = "💻"; }
    else if (/Android/i.test(ua)) { dispositivo = "Android"; icone = "📱"; }
    else if (/iPhone|iPad|iPod/i.test(ua)) { dispositivo = "iOS"; icone = "📱"; }

    let navegador = "Navegador";
    if (/Chrome/i.test(ua)) navegador = "Chrome";
    else if (/Firefox/i.test(ua)) navegador = "Firefox";
    else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) navegador = "Safari";
    else if (/Edge/i.test(ua)) navegador = "Edge";

    document.getElementById('main-content').innerHTML = `
        <div style="padding: 20px; color: white; position: relative; max-width: 500px; margin: 0 auto;">
            <span id="voltar-priv" style="position: absolute; top: 20px; left: 20px; cursor: pointer; font-size: 1.5rem; padding: 10px;">❮</span>
            <h1 style="text-align: center; margin-bottom: 30px; font-size: 1.6rem;">Privacidade e Segurança</h1>
            <div style="display: flex; flex-direction: column; gap: 20px;">
                <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 25px; text-align: center;">
                    <strong style="display: block; font-size: 1.1rem; margin-bottom: 10px;">Histórico de Visualização</strong>
                    <p style="color: #888; font-size: 0.85rem; margin-bottom: 20px;">Gerencie seu histórico de séries e filmes assistidos</p>
                    <div style="display: flex; gap: 10px; justify-content: center;">
                        <button id="btn-limpar-historico" style="flex: 1; padding: 12px; background: #e50914; border: none; border-radius: 25px; color: white; font-weight: bold; cursor: pointer;">Limpar Histórico</button>
                        <button id="btn-ver-historico" style="flex: 1; padding: 12px; background: #555; border: none; border-radius: 25px; color: white; font-weight: bold; cursor: pointer;">Ver Histórico</button>
                    </div>
                </div>
                <div style="background: rgba(255,255,255,0.05); border: 1px solid #333; border-radius: 15px; padding: 25px;">
                    <strong style="display: block; font-size: 1.1rem; margin-bottom: 5px;">Dispositivos Conectados</strong>
                    <div style="background: #111; border-radius: 10px; padding: 15px; display: flex; align-items: center; gap: 15px; margin-top: 15px;">
                        <span style="font-size: 1.5rem;">${icone}</span>
                        <div style="flex: 1;">
                            <div style="display: flex; justify-content: space-between;">
                                <span style="font-weight: bold;">${dispositivo} - ${navegador}</span>
                                <span style="color: #2ecc71; font-size: 0.8rem;">Ativo</span>
                            </div>
                            <span style="color: #666; font-size: 0.75rem;">Último acesso: Agora</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('voltar-priv').onclick = () => this.renderPerfil();

    document.getElementById('btn-limpar-historico').onclick = async () => {
        if (confirm("Tem certeza que deseja apagar todo o seu histórico?")) {
            try {
                const response = await fetch('http://localhost:3000/api/usuario', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: this.user.email, historico: [] })
                });

                if (response.ok) {
                    this.user.historico = [];
                    localStorage.setItem('usuario', JSON.stringify(this.user));
                    alert("Histórico limpo com sucesso!");
                    this.renderSubPrivacidade(); // Atualiza a tela atual
                }
            } catch (e) { alert("Erro ao limpar histórico."); }
        }
    };

    document.getElementById('btn-ver-historico').onclick = () => this.renderTelaHistorico();
},

renderTelaHistorico() {
    const historico = this.user.historico || [];

    document.getElementById('main-content').innerHTML = `
        <div style="padding: 20px; color: white; position: relative; max-width: 500px; margin: 0 auto; font-family: sans-serif;">
            <span id="voltar-da-lista" style="position: absolute; top: 20px; left: 0; cursor: pointer; font-size: 1.5rem; padding: 10px;">❮</span>
            <h1 style="text-align: center; margin-bottom: 30px; font-size: 1.5rem; font-weight: bold;">Histórico</h1>
            <div id="lista-historico" style="display: flex; flex-direction: column; gap: 20px;">
                ${historico.length > 0 
                    ? historico.map((item, index) => `
                        <div id="item-hist-${index}" style="background: #33343e; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; cursor: pointer;">
                            <img src="https://image.tmdb.org/t/p/w500${item.capa}" style="width: 100%; height: 180px; object-fit: cover;" onerror="this.src='https://via.placeholder.com/500x280?text=Sem+Imagem'">
                            <div style="padding: 15px 20px;">
                                <strong style="display: block; font-size: 1.1rem; margin-bottom: 10px;">${item.titulo}</strong>
                                <div style="width: 100%; height: 4px; background: #555; border-radius: 2px;">
                                    <div style="width: ${Math.floor(Math.random() * 40) + 60}%; height: 100%; background: #e50914; border-radius: 2px;"></div>
                                </div>
                            </div>
                        </div>
                    `).join('')
                    : `<div style="text-align: center; color: #888; padding: 40px;">Não há filmes no histórico</div>`
                }
            </div>
        </div>
    `;

    document.getElementById('voltar-da-lista').onclick = () => this.renderSubPrivacidade();

    historico.forEach((item, index) => {
        const card = document.getElementById(`item-hist-${index}`);
        if (card) {
            card.onclick = async () => {
                try {
                    const url = `https://api.themoviedb.org/3/${item.media_type || 'movie'}/${item.id}/videos?api_key=${this.apiKey}&language=pt-BR`;
                    const response = await fetch(url);
                    const data = await response.json();
                    const trailer = data.results.find(v => v.type === 'Trailer') || data.results[0];

                    if (trailer) {
                        this.iniciarVideo({
                            id: item.id,
                            title: item.titulo,
                            poster_path: item.capa,
                            media_type: item.media_type
                        }, trailer);
                        
                        // AGORA ATUALIZA: Espera um pouco o vídeo carregar e re-renderiza a lista para o item subir ao topo
                        setTimeout(() => this.renderTelaHistorico(), 1000);
                    } else {
                        alert("Trailer não encontrado.");
                    }
                } catch (e) { alert("Erro ao carregar o vídeo."); }
            };
        }
    });
},

adicionarAoHistorico(filme) {
    if (!this.user.historico) this.user.historico = [];
    const titulo = filme.titulo || filme.title || filme.name;
    
    // Remove duplicado existente
    this.user.historico = this.user.historico.filter(item => item.titulo !== titulo);

    // Adiciona no topo com os dados completos
    this.user.historico.unshift({
        id: filme.id, 
        media_type: filme.media_type || (filme.title ? 'movie' : 'tv'),
        titulo: titulo,
        capa: filme.poster_path || filme.capa, 
        data: new Date().toLocaleDateString()
    });

    if (this.user.historico.length > 20) this.user.historico.pop();
    
    // Salva Local
    localStorage.setItem('usuario', JSON.stringify(this.user));

    // Salva Servidor
    fetch('http://localhost:3000/api/usuario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.user)
    }).catch(err => console.error("Erro servidor:", err));
},

    // Função principal de ajuda (NOME CORRIGIDO para bater com o seu navegar)
    renderSubAjuda() {
        const mainContent = document.getElementById('main-content');
        if (!mainContent) return;

        mainContent.innerHTML = `
            <div style="padding: 20px; color: white; max-width: 500px; margin: 0 auto; font-family: sans-serif;">
                <span id="voltar-perfil" style="cursor: pointer; font-size: 1.5rem; padding: 10px; display: inline-block;">❮</span>
                <h1 style="text-align: center; margin-bottom: 30px; font-size: 1.6rem; font-weight: bold;">Central de Ajuda</h1>
                
                <div style="display: flex; flex-direction: column; gap: 20px;">
                    <div id="btn-faq" style="background: #1e1e26; border: 1px solid #333; border-radius: 15px; padding: 20px; cursor: pointer;">
                        <span style="font-size: 1.5rem;">?</span>
                        <strong style="display: block; margin-top: 10px;">FAQ</strong>
                        <p style="color: #888; font-size: 0.8rem;">Perguntas frequentes e respostas</p>
                    </div>

                    <div id="btn-contato" style="background: #1e1e26; border: 1px solid #333; border-radius: 15px; padding: 20px; cursor: pointer;">
                        <span style="font-size: 1.5rem;">✉</span>
                        <strong style="display: block; margin-top: 10px;">Contato</strong>
                        <p style="color: #888; font-size: 0.8rem;">Entre em contato com o suporte</p>
                    </div>

                    <div id="btn-termos" style="background: #1e1e26; border: 1px solid #333; border-radius: 15px; padding: 20px; cursor: pointer;">
                        <span style="font-size: 1.5rem;">🛡</span>
                        <strong style="display: block; margin-top: 10px;">Termos</strong>
                        <p style="color: #888; font-size: 0.8rem;">Termos de uso e privacidade</p>
                    </div>
                </div>
            </div>
        `;

        // Eventos dos botões
        document.getElementById('voltar-perfil').onclick = () => this.renderPerfil();
        document.getElementById('btn-faq').onclick = () => this.renderFAQ();
        document.getElementById('btn-contato').onclick = () => this.renderContato();
        document.getElementById('btn-termos').onclick = () => this.renderTermos();
    },

    renderFAQ() {
        const perguntas = [
            { q: "Quem somos nós?", a: "Somos uma plataforma dedicada ao melhor do entretenimento digital." },
            { q: "Onde fica localizada a empresa?", a: "Rua Edmundo Carvalho, 587" },
            { q: "Quais os benefícios?", a: "Acesso ilimitado, qualidade 4K e múltiplos perfis." },
            { q: "Por que somos os melhores?", a: "Pela nossa curadoria exclusiva e estabilidade de sinal." },
            { q: "Nossos desenvolvedores", a: "Equipe técnica especializada em alta performance." }
        ];

        document.getElementById('main-content').innerHTML = `
            <div style="padding: 20px; color: white; max-width: 500px; margin: 0 auto;">
                <span id="voltar-ajuda" style="cursor: pointer; font-size: 1.5rem; padding: 10px; display: inline-block;">❮</span>
                <h1 style="text-align: center; margin-bottom: 30px; font-size: 2rem;">FAQ</h1>
                <div style="display: flex; flex-direction: column; gap: 5px;">
                    ${perguntas.map((item, i) => `
                        <div style="background: #1a1a1a; border-radius: 8px;">
                            <div id="pergunta-${i}" style="padding: 20px; cursor: pointer; display: flex; justify-content: space-between; border-bottom: 1px solid #333;">
                                <span>+ ${item.q}</span>
                            </div>
                            <div id="ans-${i}" style="display: none; padding: 20px; color: #aaa; background: #222; font-size: 0.9rem;">
                                ${item.a}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        
        document.getElementById('voltar-ajuda').onclick = () => this.renderSubAjuda();

        perguntas.forEach((_, i) => {
            const btn = document.getElementById(`pergunta-${i}`);
            if (btn) {
                btn.onclick = () => {
                    const el = document.getElementById(`ans-${i}`);
                    el.style.display = el.style.display === 'none' ? 'block' : 'none';
                };
            }
        });
    },

    renderContato() {
        document.getElementById('main-content').innerHTML = `
            <div style="padding: 20px; color: white; max-width: 500px; margin: 0 auto;">
                <span id="voltar-ajuda" style="cursor: pointer; font-size: 1.5rem; padding: 10px; display: inline-block;">❮</span>
                <h1 style="text-align: center; margin-bottom: 30px;">Entre em Contato</h1>
                <div style="background: #1e1e26; padding: 25px; border-radius: 15px;">
                    <form id="form-contato" style="display: flex; flex-direction: column; gap: 15px;">
                        <input type="text" id="c-nome" placeholder="Nome" required style="padding: 12px; border-radius: 8px; border: none; background: #ccc; color: #000;">
                        <input type="text" id="c-sobre" placeholder="Sobrenome" required style="padding: 12px; border-radius: 8px; border: none; background: #ccc; color: #000;">
                        <input type="email" id="c-email" value="${this.user.email}" readonly style="padding: 12px; border-radius: 8px; border: none; background: #aaa; color: #333;">
                        <textarea id="c-msg" placeholder="Sua mensagem" required style="padding: 12px; border-radius: 8px; border: none; background: #ccc; color: #000; height: 100px;"></textarea>
                        <button type="submit" style="background: #e50914; color: white; padding: 15px; border: none; border-radius: 25px; font-weight: bold; cursor: pointer;">Enviar</button>
                    </form>
                </div>
            </div>
        `;
        document.getElementById('voltar-ajuda').onclick = () => this.renderSubAjuda();

        document.getElementById('form-contato').onsubmit = async (e) => {
            e.preventDefault();
            const dados = {
                nome: document.getElementById('c-nome').value,
                sobrenome: document.getElementById('c-sobre').value,
                email: document.getElementById('c-email').value,
                mensagem: document.getElementById('c-msg').value
            };

            try {
                // Ajustado para bater com a rota /contato do seu usuario.js
                const res = await fetch('http://localhost:3000/api/contato', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(dados)
                });
                if(res.ok) {
                    alert("Mensagem enviada com sucesso!");
                    this.renderSubAjuda();
                }
            } catch(e) { alert("Erro ao enviar mensagem."); }
        };
    },

    renderTermos() {
        const main = document.getElementById('main-content');
        if (!main) return;

        main.innerHTML = `
            <div style="padding: 20px; color: white; max-width: 500px; margin: 0 auto; font-family: sans-serif;">
                <span id="voltar-ajuda" style="cursor: pointer; font-size: 1.5rem; padding: 10px; display: inline-block;">❮</span>
                <h1 style="text-align: center; margin-bottom: 30px; font-size: 2rem; font-weight: bold;">Termos</h1>
                
                <div style="display: flex; flex-direction: column; gap: 20px;">
                    <div style="background: #1e1e26; padding: 20px; border-radius: 15px; border: 1px solid #333;">
                        <strong style="display: block; margin-bottom: 10px; font-size: 1.1rem;">Termos de Uso e Política de Privacidade</strong>
                        <p style="font-size: 0.85rem; color: #aaa; line-height: 1.5; margin: 0;">
                            Esta plataforma opera sob os Termos de Uso e a Política de Privacidade aqui descritos. 
                            Ao continuar utilizando nossos serviços, você reconhece estar ciente das regras para uso do conteúdo, 
                            condições de assinatura, cancelamento e tratamento dos seus dados pessoais em conformidade com a LGPD. 
                            Recomendamos a leitura completa deste documento.
                        </p>
                    </div>

                    <div style="background: #1e1e26; padding: 20px; border-radius: 15px; border: 1px solid #333;">
                        <strong style="display: block; margin-bottom: 10px; font-size: 1.1rem;">Termo de Direitos Autorais</strong>
                        <p style="font-size: 0.85rem; color: #aaa; line-height: 1.5; margin: 0;">
                            Todo o conteúdo disponível nesta plataforma, incluindo filmes, séries, imagens, logotipos e layout, 
                            é protegido por leis de direitos autorais e propriedade intelectual. É expressamente proibida a reprodução, 
                            distribuição, exibição pública ou qualquer forma de compartilhamento não autorizado do conteúdo, 
                            sob pena de responsabilização civil e criminal.
                        </p>
                    </div>
                </div>
            </div>
        `;

        // Configura o botão de voltar para a tela principal de ajuda
        document.getElementById('voltar-ajuda').onclick = () => this.renderSubAjuda();
    },

    // script.js (Dentro da sua lógica de carregamento do app)

// Supomos que this.user é onde você guarda os dados do usuário logado
// this.user = { nome: 'João', email: '...', foto: 'https://...', cor: '#e50914' };

// script.js

atualizarAvatarNaNav(urlForcada = null, corForcada = null) {
    const navAvatar = document.getElementById('nav-avatar');
    if (!navAvatar) return;

    let url = urlForcada;
    let cor = corForcada;

    // 1. Se não recebeu nada por parâmetro, tenta extrair do que está salvo
    if (!url && this.user) {
        const fotoSalva = this.user.foto;
        cor = this.user.cor;

        // Se o que estiver salvo for o HTML do avatar (com <img> dentro)
        if (fotoSalva && fotoSalva.includes('<img')) {
            const match = fotoSalva.match(/src="([^"]+)"/);
            url = match ? match[1] : null;
        } else if (fotoSalva && !fotoSalva.includes('<')) {
            // Se for apenas o link direto
            url = fotoSalva;
        }
    }

    // 2. O SEGREDO: Se não tem foto (usuário novo ou sem avatar), 
    // usamos o emoji/ícone de "Sem Perfil" que você tem no renderSubPerfil
    if (!url || url === 'undefined' || url === 'null') {
        // Removemos a imagem de fundo para aparecer o texto/emoji abaixo
        document.documentElement.style.setProperty('--user-avatar-url', 'none');
        navAvatar.style.backgroundColor = '#333';
        navAvatar.style.borderColor = '#7d41ff';
        navAvatar.innerHTML = '<span style="font-size: 14px; color: #666;">👤</span>';
        navAvatar.style.display = 'flex';
        navAvatar.style.alignItems = 'center';
        navAvatar.style.justifyContent = 'center';
        return; // Sai da função aqui pois não tem imagem para carregar
    }

    // 3. Se TEM imagem, limpa o ícone anterior e aplica a foto + cor
    navAvatar.innerHTML = ''; // Remove o bonequinho 👤
    document.documentElement.style.setProperty('--user-avatar-url', `url('${url}')`);
    navAvatar.style.backgroundColor = cor || '#333';
    navAvatar.style.borderColor = cor || '#7d41ff';
},

    renderLogin() {
    // AQUI: Força a barra inferior a mostrar o bonequinho padrão (👤)
    this.atualizarAvatarNaNav(null, null);
    
    document.getElementById('main-content').innerHTML = `
        <div class="auth-container" style="max-width:400px; margin:100px auto; padding:20px; background:#141414; border-radius:8px;">
            <h2 style="color:white; margin-bottom:20px;">Entrar</h2>
            <form id="login-form" style="display:flex; flex-direction:column; gap:15px;">
                <input type="email" id="login-email" placeholder="E-mail" required style="padding:10px; border-radius:4px; border:none;">
                
                <div style="position: relative;">
                    <input type="password" id="login-pass" placeholder="Senha" required style="width: 100%; padding:10px; border-radius:4px; border:none;">
                    <span id="toggle-login-pass" style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); cursor: pointer; color: #7d41ff;">👁️</span>
                </div>

                <button type="submit" class="modal-btn btn-watch">Entrar</button>
            </form>
            <p style="color:gray; margin-top:15px;">Novo por aqui? <span id="go-to-cadastro" style="color:white; cursor:pointer;">Assine agora.</span></p>
        </div>
    `;

    // --- LÓGICA DE MOSTRAR SENHA (OLHINHO) ---
    const setupToggle = (idBtn, idInput) => {
        const btn = document.getElementById(idBtn);
        const input = document.getElementById(idInput);
        if (!btn || !input) return;

        btn.onclick = () => {
            const isPass = input.type === "password";
            input.type = isPass ? "text" : "password";
            btn.innerText = isPass ? "🔒" : "👁️";
        };
    };

    setupToggle('toggle-login-pass', 'login-pass');

    document.getElementById('login-form').onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-pass').value;

        try {
            const res = await fetch('http://localhost:3000/api/login', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ email, senha: password }) 
            });
            
            if (res.ok) {
                const dados = await res.json();
                localStorage.setItem('usuario', JSON.stringify(dados.usuario)); 
                location.reload();
            } else {
                alert("Dados incorretos!");
            }
        } catch (err) {
            alert("Erro ao conectar com o servidor.");
        }
    };

    document.getElementById('go-to-cadastro').onclick = () => this.renderCadastro();
},

    renderCadastro() {
    // AQUI: Força a barra inferior a mostrar o bonequinho padrão (👤)
    this.atualizarAvatarNaNav(null, null);
    
    document.getElementById('main-content').innerHTML = `
        <div class="auth-container" style="max-width:400px; margin:50px auto; padding:20px; background:#141414; border-radius:8px;">
            <h2 style="color:white; margin-bottom:20px;">Criar Conta</h2>
            <form id="cadastro-form" style="display:flex; flex-direction:column; gap:15px;">
                <input type="text" id="cad-nome" placeholder="Seu Nome completo" required style="padding:10px; border-radius:4px; border:none;">
                <input type="email" id="cad-email" placeholder="E-mail" required style="padding:10px; border-radius:4px; border:none;">
                
                <div style="position: relative;">
                    <input type="password" id="cad-pass" placeholder="Senha" required style="width: 100%; padding:10px; border-radius:4px; border:none;">
                    <span id="toggle-cad-pass" style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); cursor: pointer; color: #7d41ff;">👁️</span>
                </div>

                <div style="position: relative;">
                    <input type="password" id="cad-confirm-pass" placeholder="Confirmar Senha" required style="width: 100%; padding:10px; border-radius:4px; border:none;">
                    <span id="toggle-cad-confirm" style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); cursor: pointer; color: #7d41ff;">👁️</span>
                </div>

                <button type="submit" class="modal-btn btn-watch">Finalizar Cadastro</button>
            </form>
            <p style="color:gray; margin-top:15px;">Já tem conta? <span id="go-to-login" style="color:white; cursor:pointer;">Entrar.</span></p>
        </div>
    `;

    // --- LÓGICA DE MOSTRAR SENHA (OLHINHO) ---
    const setupToggle = (idBtn, idInput) => {
        const btn = document.getElementById(idBtn);
        const input = document.getElementById(idInput);
        if (!btn || !input) return;

        btn.onclick = () => {
            const isPass = input.type === "password";
            input.type = isPass ? "text" : "password";
            btn.innerText = isPass ? "🔒" : "👁️";
        };
    };

    setupToggle('toggle-cad-pass', 'cad-pass');
    setupToggle('toggle-cad-confirm', 'cad-confirm-pass');

    document.getElementById('cadastro-form').onsubmit = async (e) => {
        e.preventDefault();
        const nome = document.getElementById('cad-nome').value;
        const email = document.getElementById('cad-email').value;
        const password = document.getElementById('cad-pass').value;
        const confirmPassword = document.getElementById('cad-confirm-pass').value;

        if (password !== confirmPassword) {
            alert("As senhas não coincidem!");
            return;
        }

        try {
            const res = await fetch('http://localhost:3000/api/registrar', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ 
                    nome: nome, 
                    email: email, 
                    senha: password 
                })
            });

            if (res.ok) {
                alert("Conta criada com sucesso!");
                this.renderLogin();
            } else {
                const erro = await res.json();
                alert(erro.erro || "Erro ao cadastrar.");
            }
        } catch (err) {
            alert("Erro no servidor.");
        }
    };

    document.getElementById('go-to-login').onclick = () => this.renderLogin();
}
};

// No final do script.js
window.App = App;

App.init();