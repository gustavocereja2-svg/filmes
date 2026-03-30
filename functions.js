const API_KEY = '2de315eb5fb88b6536c0eb39e96dce36';
const BASE_URL = 'https://api.themoviedb.org/3';

export async function buscarFilmes(endpoint) {
    try {
        // AJUSTE AQUI: Verifica se já existe um '?' no endpoint
        const separador = endpoint.includes('?') ? '&' : '?';
        const url = `${BASE_URL}${endpoint}${separador}api_key=${API_KEY}&language=pt-BR`;
        
        const res = await fetch(url);
        const data = await res.json();
        return data.results || [];
    } catch (err) {
        console.error("Erro ao buscar dados:", err);
        return [];
    }
}

export function criarCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    const poster = movie.poster_path 
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` 
        : 'https://via.placeholder.com/500x750?text=Sem+Poster';
    card.innerHTML = `<img src="${poster}" alt="Poster">`;
    return card;
}