from flask import Flask, render_template, jsonify, request, make_response
import math
import json
from datetime import datetime

app = Flask(__name__)

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/calcola_traiettoria', methods=['POST'])
def calcola_traiettoria():
    try:
        data = request.get_json()
        
        # Parametri dalla richiesta
        velocita = float(data.get('velocita', 50))
        angolo_gradi = float(data.get('angolo', 45))
        
        # Conversione angolo in radianti
        angolo_rad = math.radians(angolo_gradi)
        
        # Costanti fisiche
        g = 9.81  # accelerazione di gravità (m/s²)
        
        # Componenti velocità iniziale
        vx = velocita * math.cos(angolo_rad)  # velocità orizzontale
        vy = velocita * math.sin(angolo_rad)  # velocità verticale
        
        # Calcoli principali
        tempo_volo = 2 * vy / g
        gittata = vx * tempo_volo
        altezza_max = (vy * vy) / (2 * g)
        tempo_altezza_max = vy / g
        
        # Calcolo punti della traiettoria
        punti_traiettoria = []
        num_punti = 50  # numero di punti per disegnare la curva
        
        for i in range(num_punti + 1):
            t = (tempo_volo * i) / num_punti
            
            # Equazioni del moto parabolico
            x = vx * t
            y = vy * t - 0.5 * g * t * t
            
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
        
    except Exception as e:
        return jsonify({
            'errore': str(e),
            'successo': False
        })

@app.route('/esporta_excel', methods=['POST'])
def esporta_excel():
    try:
        data = request.get_json()
        lanci = data.get('lanci', [])
        
        # Crea contenuto CSV (compatibile con Excel)
        csv_content = "Lancio,Data/Ora,Velocità (m/s),Angolo (°),Tempo Volo (s),Gittata (m),Altezza Max (m),Vx (m/s),Vy (m/s)\n"
        
        for i, lancio in enumerate(lanci, 1):
            csv_content += f"{i},{lancio['timestamp']},{lancio['velocita_iniziale']},{lancio['angolo']},{lancio['tempo_volo']},{lancio['gittata']},{lancio['altezza_max']},{lancio['componenti_velocita']['vx']},{lancio['componenti_velocita']['vy']}\n"
        
        # Crea risposta con file CSV
        response = make_response(csv_content)
        response.headers["Content-Disposition"] = f"attachment; filename=simulazioni_cannone_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        response.headers["Content-Type"] = "text/csv"
        
        return response
        
    except Exception as e:
        return jsonify({
            'errore': str(e),
            'successo': False
        })

if __name__ == '__main__':
    app.run(debug=True)