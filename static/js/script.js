// Configurazione e costanti
const CONFIG = {
    MARGINE_CANVAS: 50,
    NUMERO_PUNTI_TRAIETTORIA: 50,
    SCALA_RIDUZIONE: 0.8,
    RAGGIO_PROIETTILE: 12,
    RAGGIO_PUNTO_MAX: 6,
    COLORI_TRACCE: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'],
    GRAVITA: 9.81
};

// Variabili globali (gestione stato applicazione)
let animazioneId = null;
let datiTraiettoria = null;
let indiceAnimazione = 0;
let animazioneInPausa = false;
let lanci = []; // Array per conservare tutti i lanci
let velocitaAnimazione = 3;

// ===== FUNZIONI HELPER =====

/**
 * Calcola i parametri di scala per il disegno sul canvas
 * @returns {Object} Oggetto con margine, scala, gittataMax, altezzaMax
 */
function calcolaParametriScala() {
    const canvas = document.getElementById('canvas');

    if (lanci.length === 0) {
        return {
            margine: CONFIG.MARGINE_CANVAS,
            scala: 1,
            gittataMax: 100,
            altezzaMax: 50
        };
    }

    const gittataMax = Math.max(...lanci.map(l => l.gittata));
    const altezzaMax = Math.max(...lanci.map(l => l.altezza_max));

    const larghezzaDisegno = canvas.width - 2 * CONFIG.MARGINE_CANVAS;
    const altezzaDisegno = canvas.height - 2 * CONFIG.MARGINE_CANVAS;

    const scalaX = larghezzaDisegno / gittataMax;
    const scalaY = altezzaDisegno / altezzaMax;
    const scala = Math.min(scalaX, scalaY) * CONFIG.SCALA_RIDUZIONE;

    return {
        margine: CONFIG.MARGINE_CANVAS,
        scala,
        gittataMax,
        altezzaMax
    };
}

/**
 * Gestisce errori di rete e mostra messaggi appropriati
 * @param {Error} error - L'errore da gestire
 * @param {string} contesto - Contesto dell'errore
 */
function gestisciErrore(error, contesto = '') {
    console.error(`Errore ${contesto}:`, error);
    const messaggio = contesto ? `Errore ${contesto}` : 'Si è verificato un errore';
    alert(`${messaggio}: ${error.message || 'Errore sconosciuto'}`);
}

// ===== EVENT LISTENERS =====

// Event listeners per gli slider
document.getElementById('velocita').addEventListener('input', function() {
    document.getElementById('velocita-valore').textContent = this.value;
});

document.getElementById('angolo').addEventListener('input', function() {
    document.getElementById('angolo-valore').textContent = this.value;
});

document.getElementById('velocita-animazione').addEventListener('input', function() {
    velocitaAnimazione = parseInt(this.value);
    const valori = ['Molto Lenta', 'Lenta', 'Normale', 'Veloce', 'Molto Veloce'];
    const etichette = ['Molto Lenta', 'Lenta', 'Normale', 'Veloce', 'Molto Veloce', 'Rapida', 'Molto Rapida', 'Ultra Rapida', 'Istantanea', 'Flash'];
    document.getElementById('velocita-animazione-valore').textContent = etichette[this.value - 1] || 'Normale';
});

// Funzione principale per calcolare la traiettoria
function calcolaTraiettoria() {
    const velocita = document.getElementById('velocita').value;
    const angolo = document.getElementById('angolo').value;
    
    // Ferma animazione precedente se attiva
    if (animazioneId) {
        cancelAnimationFrame(animazioneId);
    }
    
    // Attiva animazione pulsante
    const pulsanteLancia = document.getElementById('lancia');
    pulsanteLancia.classList.add('pulsante-attivo');
    pulsanteLancia.textContent = '🔄 CALCOLANDO...';
    pulsanteLancia.disabled = true;
    
    // Invia richiesta al server Python
    fetch('/calcola_traiettoria', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            velocita: velocita,
            angolo: angolo
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.successo) {
            // Aggiorna i risultati nell'interfaccia
            document.getElementById('tempo').textContent = data.tempo_volo + ' s';
            document.getElementById('gittata').textContent = data.gittata + ' m';
            document.getElementById('altezza').textContent = data.altezza_max + ' m';
            
            // Assegna colore alla traccia
            data.colore = CONFIG.COLORI_TRACCE[lanci.length % CONFIG.COLORI_TRACCE.length];
            
            // Aggiunge il lancio all'array
            lanci.push(data);
            document.getElementById('conta-lanci').textContent = lanci.length;
            
            // Aggiorna la tabella
            aggiornaTabella();
            
            // Salva i dati per l'animazione
            datiTraiettoria = data;
            
            // Disegna tutte le traiettorie
            disegnaTutteLeTraiettorie();
            
            // Avvia l'animazione del proiettile
            setTimeout(() => {
                avviaAnimazioneProiettile(data);
            }, 500);
            
        } else {
            alert('Errore nei calcoli: ' + data.errore);
        }
    })
    .catch(error => {
        gestisciErrore(error, 'nella comunicazione con il server');
    })
    .finally(() => {
        // Ripristina il pulsante
        pulsanteLancia.classList.remove('pulsante-attivo');
        pulsanteLancia.textContent = '🚀 LANCIA!';
        pulsanteLancia.disabled = false;
    });
}

// Funzione per cancellare tutte le tracce
function cancellaTracce() {
    if (confirm('Sei sicuro di voler cancellare tutte le tracce salvate?')) {
        lanci = [];
        document.getElementById('conta-lanci').textContent = '0';
        
        // Ferma animazione se attiva
        if (animazioneId) {
            cancelAnimationFrame(animazioneId);
        }
        
        // Pulisci canvas
        const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Pulisci tabella
        document.getElementById('corpo-tabella').innerHTML = '';
        
        // Nasconde pulsante pausa
        document.getElementById('pausa-animazione').style.display = 'none';
        
        alert('Tutte le tracce sono state cancellate!');
    }
}

// Funzione per gestire pausa/play dell'animazione
function toggleAnimazione() {
    const pulsantePausa = document.getElementById('pausa-animazione');
    
    if (animazioneInPausa) {
        animazioneInPausa = false;
        pulsantePausa.textContent = '⏸️ PAUSA';
        if (datiTraiettoria) {
            avviaAnimazioneProiettile(datiTraiettoria);
        }
    } else {
        animazioneInPausa = true;
        pulsantePausa.textContent = '▶️ PLAY';
        if (animazioneId) {
            cancelAnimationFrame(animazioneId);
        }
    }
}

// Funzione per disegnare tutte le traiettorie salvate
function disegnaTutteLeTraiettorie() {
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    // Pulisce il canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (lanci.length === 0) return;

    // Calcola scala basata su tutti i lanci
    const { margine, scala, gittataMax, altezzaMax } = calcolaParametriScala();
    
    // Disegna il suolo
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(margine, canvas.height - margine);
    ctx.lineTo(canvas.width - margine, canvas.height - margine);
    ctx.stroke();
    
    // Disegna griglia
    disegnaGriglia(ctx, canvas, margine, scala, gittataMax, altezzaMax);
    
    // Disegna tutte le traiettorie
    lanci.forEach((lancio, index) => {
        disegnaTraiettoriaSingola(ctx, lancio, margine, scala, canvas.height);
        
        // Disegna il cannone per l'ultimo lancio
        if (index === lanci.length - 1) {
            disegnaCannone(ctx, margine, canvas.height - margine, lancio.angolo, scala);
        }
    });
    
    // Legenda
    disegnaLegenda(ctx, canvas);
}

// Funzione per disegnare una singola traiettoria
function disegnaTraiettoriaSingola(ctx, lancio, margine, scala, canvasHeight) {
    // Disegna la traiettoria
    ctx.strokeStyle = lancio.colore;
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    let primoVero = true;
    lancio.punti_traiettoria.forEach(punto => {
        const x = margine + punto.x * scala;
        const y = canvasHeight - margine - punto.y * scala;
        
        if (primoVero) {
            ctx.moveTo(x, y);
            primoVero = false;
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
    
    // Evidenzia il punto di altezza massima
    const puntoMax = lancio.punto_altezza_max;
    const xMax = margine + puntoMax.x * scala;
    const yMax = canvasHeight - margine - puntoMax.y * scala;
    
    ctx.fillStyle = lancio.colore;
    ctx.beginPath();
    ctx.arc(xMax, yMax, CONFIG.RAGGIO_PUNTO_MAX, 0, 2 * Math.PI);
    ctx.fill();
    
    // Bordo nero per il punto massimo
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.stroke();
}

// Funzione per disegnare il cannone
function disegnaCannone(ctx, x, y, angolo, scala) {
    ctx.save();
    
    // Base del cannone
    ctx.fillStyle = '#666';
    ctx.fillRect(x - 20, y - 15, 40, 30);
    
    // Ruote
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(x - 15, y + 5, 8, 0, 2 * Math.PI);
    ctx.arc(x + 15, y + 5, 8, 0, 2 * Math.PI);
    ctx.fill();
    
    // Canna del cannone
    ctx.translate(x, y);
    ctx.rotate(-angolo * Math.PI / 180);
    
    ctx.fillStyle = '#333';
    ctx.fillRect(0, -8, 50, 16);
    
    // Bocca del cannone
    ctx.fillStyle = '#000';
    ctx.fillRect(45, -6, 8, 12);
    
    ctx.restore();
    
    // Indicatore angolo
    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 35, 0, -angolo * Math.PI / 180, angolo < 0);
    ctx.stroke();
    
    // Testo angolo
    ctx.fillStyle = '#00FF00';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`${angolo}°`, x + 40, y - 15);
}

// Funzione per disegnare la griglia
function disegnaGriglia(ctx, canvas, margine, scala, gittataMax, altezzaMax) {
    ctx.strokeStyle = '#DDD';
    ctx.lineWidth = 1;
    ctx.font = '11px Arial';
    ctx.fillStyle = '#666';
    ctx.textAlign = 'center';
    
    // Linee verticali (ogni 10m o scala adatta)
    const stepX = Math.max(10, Math.ceil(gittataMax / 15) * 5);
    for (let i = 0; i * stepX <= gittataMax; i++) {
        const x = margine + (i * stepX * scala);
        if (x < canvas.width - margine) {
            ctx.beginPath();
            ctx.moveTo(x, margine);
            ctx.lineTo(x, canvas.height - margine);
            ctx.stroke();
            
            // Etichette asse X
            if (i > 0) {
                ctx.fillText(`${i * stepX}m`, x, canvas.height - margine + 20);
            }
        }
    }
    
    // Linee orizzontali
    const stepY = Math.max(5, Math.ceil(altezzaMax / 10) * 5);
    for (let i = 0; i * stepY <= altezzaMax; i++) {
        const y = canvas.height - margine - (i * stepY * scala);
        if (y > margine) {
            ctx.beginPath();
            ctx.moveTo(margine, y);
            ctx.lineTo(canvas.width - margine, y);
            ctx.stroke();
            
            // Etichette asse Y
            if (i > 0) {
                ctx.textAlign = 'right';
                ctx.fillText(`${i * stepY}m`, margine - 10, y + 4);
            }
        }
    }
}

// Funzione per disegnare la legenda
function disegnaLegenda(ctx, canvas) {
    if (lanci.length <= 1) return;
    
    const x = canvas.width - 200;
    const y = 20;
    
    // Background legenda
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(x - 10, y - 10, 190, lanci.length * 25 + 30);
    
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Lanci:', x, y + 10);
    
    lanci.forEach((lancio, index) => {
        const yPos = y + 30 + index * 25;
        
        // Quadratino colorato
        ctx.fillStyle = lancio.colore;
        ctx.fillRect(x, yPos - 8, 15, 15);
        
        // Testo
        ctx.fillStyle = '#333';
        ctx.font = '11px Arial';
        ctx.fillText(`#${index + 1}: ${lancio.velocita_iniziale}m/s, ${lancio.angolo}°`, x + 20, yPos + 3);
    });
}

// Funzione per animare il proiettile
function avviaAnimazioneProiettile(data) {
    indiceAnimazione = 0;
    document.getElementById('pausa-animazione').style.display = 'inline-block';
    
    function anima() {
        if (animazioneInPausa) return;
        
        if (indiceAnimazione < data.punti_traiettoria.length) {
            // Ridisegna tutte le traiettorie
            disegnaTutteLeTraiettorie();
            
            // Disegna il proiettile nella posizione attuale
            const puntoAttuale = data.punti_traiettoria[indiceAnimazione];
            const canvas = document.getElementById('canvas');
            const ctx = canvas.getContext('2d');

            // Calcola posizione del proiettile
            const { margine, scala } = calcolaParametriScala();
            
            const xProiettile = margine + puntoAttuale.x * scala;
            const yProiettile = canvas.height - margine - puntoAttuale.y * scala;
            
            // Disegna il proiettile più grande e visibile
            ctx.save();
            
            // Ombra del proiettile
            ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetX = 3;
            ctx.shadowOffsetY = 3;
            
            // Corpo del proiettile (sfera metallica)
            const gradiente = ctx.createRadialGradient(
                xProiettile - 3,
                yProiettile - 3,
                0,
                xProiettile,
                yProiettile,
                CONFIG.RAGGIO_PROIETTILE
            );
            gradiente.addColorStop(0, '#FFD700');
            gradiente.addColorStop(0.7, '#FFA500');
            gradiente.addColorStop(1, '#FF8C00');

            ctx.fillStyle = gradiente;
            ctx.beginPath();
            ctx.arc(xProiettile, yProiettile, CONFIG.RAGGIO_PROIETTILE, 0, 2 * Math.PI);
            ctx.fill();
            
            // Bordo del proiettile
            ctx.strokeStyle = '#B8860B';
            ctx.lineWidth = 2;
            ctx.stroke();
            
            // Riflesso
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.beginPath();
            ctx.arc(xProiettile - 4, yProiettile - 4, 4, 0, 2 * Math.PI);
            ctx.fill();
            
            ctx.restore();
            
            // Scia del proiettile
            if (indiceAnimazione > 5) {
                ctx.strokeStyle = 'rgba(255, 165, 0, 0.3)';
                ctx.lineWidth = 4;
                ctx.beginPath();
                
                for (let i = Math.max(0, indiceAnimazione - 5); i < indiceAnimazione; i++) {
                    const puntoPrecedente = data.punti_traiettoria[i];
                    const xPrec = margine + puntoPrecedente.x * scala;
                    const yPrec = canvas.height - margine - puntoPrecedente.y * scala;
                    
                    if (i === Math.max(0, indiceAnimazione - 5)) {
                        ctx.moveTo(xPrec, yPrec);
                    } else {
                        ctx.lineTo(xPrec, yPrec);
                    }
                }
                ctx.stroke();
            }
            
            // Pannello informazioni in tempo reale
            disegnaPannelloInfo(ctx, puntoAttuale, data);
            
            // Incrementa indice con velocità variabile
            indiceAnimazione += velocitaAnimazione;
            
            // Continua l'animazione
            animazioneId = requestAnimationFrame(anima);
        } else {
            // Animazione completata
            document.getElementById('pausa-animazione').style.display = 'none';
            
            // Effetto finale
            setTimeout(() => {
                mostraEffettoImpatto(data);
            }, 200);
        }
    }
    
    anima();
}

// Funzione per mostrare il pannello informazioni
function disegnaPannelloInfo(ctx, puntoAttuale, data) {
    const canvas = document.getElementById('canvas');
    
    // Background pannello
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(10, 10, 220, 120);
    
    // Bordo pannello
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 220, 120);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    
    // Informazioni in tempo reale
    ctx.fillText('📊 DATI IN TEMPO REALE', 20, 30);
    ctx.fillStyle = '#FFD700';
    ctx.font = '11px Arial';
    ctx.fillText(`⏱️ Tempo: ${puntoAttuale.tempo}s`, 20, 50);
    ctx.fillText(`📍 Posizione X: ${puntoAttuale.x}m`, 20, 65);
    ctx.fillText(`📍 Posizione Y: ${puntoAttuale.y}m`, 20, 80);
    
    // Velocità istantanea
    const vx = data.componenti_velocita.vx;
    const vy_attuale = data.componenti_velocita.vy - CONFIG.GRAVITA * puntoAttuale.tempo;
    const v_totale = Math.sqrt(vx * vx + vy_attuale * vy_attuale);
    
    ctx.fillText(`🚀 Velocità: ${v_totale.toFixed(1)}m/s`, 20, 95);
    ctx.fillText(`📊 Vₓ: ${vx}m/s | Vᵧ: ${vy_attuale.toFixed(1)}m/s`, 20, 110);
}

// Funzione per mostrare l'effetto impatto
function mostraEffettoImpatto(data) {
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    // Calcola posizione impatto
    const { margine, scala } = calcolaParametriScala();
    
    const xImpatto = margine + data.gittata * scala;
    const yImpatto = canvas.height - margine;
    
    // Animazione esplosione
    let raggioEsplosione = 0;
    const maxRaggio = 30;
    
    function animaEsplosione() {
        if (raggioEsplosione < maxRaggio) {
            // Ridisegna tutto
            disegnaTutteLeTraiettorie();
            
            // Cerchi concentrici dell'esplosione
            for (let i = 0; i < 3; i++) {
                ctx.strokeStyle = `rgba(255, ${100 - i * 30}, 0, ${1 - raggioEsplosione / maxRaggio})`;
                ctx.lineWidth = 4 - i;
                ctx.beginPath();
                ctx.arc(xImpatto, yImpatto, raggioEsplosione - i * 5, 0, 2 * Math.PI);
                ctx.stroke();
            }
            
            raggioEsplosione += 2;
            requestAnimationFrame(animaEsplosione);
        }
    }
    
    animaEsplosione();
}

// Funzione per aggiornare la tabella
function aggiornaTabella() {
    const corpoTabella = document.getElementById('corpo-tabella');
    corpoTabella.innerHTML = '';
    
    lanci.forEach((lancio, index) => {
        const riga = document.createElement('tr');
        riga.innerHTML = `
            <td><strong>#${index + 1}</strong></td>
            <td>${lancio.timestamp.split(' ')[1]}</td>
            <td>${lancio.velocita_iniziale}</td>
            <td>${lancio.angolo}</td>
            <td>${lancio.tempo_volo}</td>
            <td>${lancio.gittata}</td>
            <td>${lancio.altezza_max}</td>
            <td>${lancio.componenti_velocita.vx}</td>
            <td>${lancio.componenti_velocita.vy}</td>
            <td><div class="colore-traccia" style="background-color: ${lancio.colore}"></div></td>
        `;
        corpoTabella.appendChild(riga);
    });
}

// Funzione per esportare in Excel
function esportaExcel() {
    if (lanci.length === 0) {
        alert('Non ci sono dati da esportare! Effettua almeno un lancio.');
        return;
    }
    
    fetch('/esporta_excel', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            lanci: lanci
        })
    })
    .then(response => {
        if (response.ok) {
            return response.blob();
        }
        throw new Error('Errore nell\'esportazione');
    })
    .then(blob => {
        // Crea link per download
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `simulazioni_cannone_${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        alert('File Excel esportato con successo!');
    })
    .catch(error => {
        gestisciErrore(error, 'nell\'esportazione del file');
    });
}

// Inizializzazione al caricamento della pagina
window.addEventListener('load', function() {
    // Carica un esempio dopo 1 secondo
    setTimeout(() => {
        calcolaTraiettoria();
    }, 1000);
    
    // Imposta i valori iniziali degli slider
    document.getElementById('velocita-animazione-valore').textContent = 'Normale';
});