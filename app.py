"""
Simulatore di Cannone - Applicazione Flask per simulazione fisica del moto parabolico
Permette di calcolare e visualizzare la traiettoria di un proiettile
"""
from flask import Flask, render_template, jsonify, request, make_response
import math
import json
from datetime import datetime
import logging
import os
from dotenv import load_dotenv

# Carica variabili d'ambiente da file .env
load_dotenv()

# Configurazione logging
log_level = os.environ.get('LOG_LEVEL', 'INFO').upper()
logging.basicConfig(
    level=getattr(logging, log_level, logging.INFO),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = Flask(__name__)

# Configurazione
app.config['DEBUG'] = os.environ.get('FLASK_DEBUG', 'False').lower() == 'true'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max request size

# Costanti fisiche
GRAVITA = 9.81  # m/s²
MIN_VELOCITA = 1
MAX_VELOCITA = 200
MIN_ANGOLO = 0
MAX_ANGOLO = 90

def valida_parametri(velocita, angolo):
    """
    Valida i parametri di input per la simulazione

    Args:
        velocita (float): Velocità iniziale in m/s
        angolo (float): Angolo di lancio in gradi

    Returns:
        tuple: (bool, str) - (validità, messaggio errore)
    """
    try:
        velocita = float(velocita)
        angolo = float(angolo)

        if not MIN_VELOCITA <= velocita <= MAX_VELOCITA:
            return False, f"Velocità deve essere tra {MIN_VELOCITA} e {MAX_VELOCITA} m/s"

        if not MIN_ANGOLO <= angolo <= MAX_ANGOLO:
            return False, f"Angolo deve essere tra {MIN_ANGOLO} e {MAX_ANGOLO} gradi"

        return True, ""
    except (ValueError, TypeError) as e:
        return False, f"Parametri non validi: {str(e)}"


@app.route('/')
def home():
    """Render della pagina principale"""
    return render_template('index.html')

@app.route('/calcola_traiettoria', methods=['POST'])
def calcola_traiettoria():
    """
    Calcola la traiettoria di un proiettile basandosi sui parametri forniti

    Returns:
        JSON: Dati della traiettoria o errore
    """
    try:
        data = request.get_json()

        if not data:
            logger.warning("Richiesta senza dati JSON")
            return jsonify({
                'errore': 'Nessun dato fornito',
                'successo': False
            }), 400

        # Parametri dalla richiesta
        velocita = data.get('velocita', 50)
        angolo_gradi = data.get('angolo', 45)

        # Validazione parametri
        valido, msg_errore = valida_parametri(velocita, angolo_gradi)
        if not valido:
            logger.warning(f"Parametri non validi: {msg_errore}")
            return jsonify({
                'errore': msg_errore,
                'successo': False
            }), 400

        velocita = float(velocita)
        angolo_gradi = float(angolo_gradi)

        logger.info(f"Calcolo traiettoria: v={velocita}m/s, θ={angolo_gradi}°")

        # Conversione angolo in radianti
        angolo_rad = math.radians(angolo_gradi)

        # Componenti velocità iniziale
        vx = velocita * math.cos(angolo_rad)  # velocità orizzontale
        vy = velocita * math.sin(angolo_rad)  # velocità verticale
        
        # Calcoli principali
        tempo_volo = 2 * vy / GRAVITA
        gittata = vx * tempo_volo
        altezza_max = (vy * vy) / (2 * GRAVITA)
        tempo_altezza_max = vy / GRAVITA
        
        # Calcolo punti della traiettoria
        punti_traiettoria = []
        num_punti = 50  # numero di punti per disegnare la curva
        
        for i in range(num_punti + 1):
            t = (tempo_volo * i) / num_punti
            
            # Equazioni del moto parabolico
            x = vx * t
            y = vy * t - 0.5 * GRAVITA * t * t
            
            # Aggiungi punto solo se y >= 0 (sopra il suolo)
            if y >= 0:
                punti_traiettoria.append({
                    'x': round(x, 2),
                    'y': round(y, 2),
                    'tempo': round(t, 2)
                })
        
        # Punto di altezza massima
        x_max = vx * tempo_altezza_max
        punto_altezza_max = {
            'x': round(x_max, 2),
            'y': round(altezza_max, 2),
            'tempo': round(tempo_altezza_max, 2)
        }
        
        return jsonify({
            'tempo_volo': round(tempo_volo, 2),
            'gittata': round(gittata, 2),
            'altezza_max': round(altezza_max, 2),
            'velocita_iniziale': velocita,
            'angolo': angolo_gradi,
            'punti_traiettoria': punti_traiettoria,
            'punto_altezza_max': punto_altezza_max,
            'componenti_velocita': {
                'vx': round(vx, 2),
                'vy': round(vy, 2)
            },
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'id_lancio': f"lancio_{int(datetime.now().timestamp())}",
            'successo': True
        })

    except ValueError as e:
        logger.error(f"Errore di validazione: {str(e)}")
        return jsonify({
            'errore': f'Errore nei parametri: {str(e)}',
            'successo': False
        }), 400
    except Exception as e:
        logger.error(f"Errore nel calcolo traiettoria: {str(e)}", exc_info=True)
        return jsonify({
            'errore': 'Errore interno nel calcolo',
            'successo': False
        }), 500


@app.route('/esporta_excel', methods=['POST'])
def esporta_excel():
    """
    Esporta i dati dei lanci in formato CSV (compatibile con Excel)

    Returns:
        CSV file: File con i dati di tutti i lanci
    """
    try:
        data = request.get_json()

        if not data:
            logger.warning("Richiesta esportazione senza dati")
            return jsonify({
                'errore': 'Nessun dato fornito',
                'successo': False
            }), 400

        lanci = data.get('lanci', [])

        if not lanci:
            logger.warning("Richiesta esportazione senza lanci")
            return jsonify({
                'errore': 'Nessun lancio da esportare',
                'successo': False
            }), 400

        logger.info(f"Esportazione di {len(lanci)} lanci")
        
        # Crea contenuto CSV (compatibile con Excel)
        csv_content = "Lancio,Data/Ora,Velocità (m/s),Angolo (°),Tempo Volo (s),Gittata (m),Altezza Max (m),Vx (m/s),Vy (m/s)\n"
        
        for i, lancio in enumerate(lanci, 1):
            csv_content += f"{i},{lancio['timestamp']},{lancio['velocita_iniziale']},{lancio['angolo']},{lancio['tempo_volo']},{lancio['gittata']},{lancio['altezza_max']},{lancio['componenti_velocita']['vx']},{lancio['componenti_velocita']['vy']}\n"
        
        # Crea risposta con file CSV
        response = make_response(csv_content)
        response.headers["Content-Disposition"] = f"attachment; filename=simulazioni_cannone_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        response.headers["Content-Type"] = "text/csv"
        
        return response

    except KeyError as e:
        logger.error(f"Dati mancanti nell'esportazione: {str(e)}")
        return jsonify({
            'errore': f'Dati incompleti: {str(e)}',
            'successo': False
        }), 400
    except Exception as e:
        logger.error(f"Errore nell'esportazione: {str(e)}", exc_info=True)
        return jsonify({
            'errore': 'Errore interno nell\'esportazione',
            'successo': False
        }), 500


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=app.config['DEBUG'])