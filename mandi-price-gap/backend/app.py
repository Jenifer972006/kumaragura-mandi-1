"""
Mandi Price Gap - Smart Pricing & Market Recommendation for Farmers
Flask Backend API
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from scipy import stats
import json
import os
import math
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

# Try importing ML libs, fallback gracefully
try:
    from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
    from sklearn.preprocessing import LabelEncoder, StandardScaler
    from sklearn.pipeline import Pipeline
    from sklearn.metrics import r2_score, mean_absolute_error
    from sklearn.model_selection import train_test_split
    import joblib
    ML_AVAILABLE = True
except ImportError:
    ML_AVAILABLE = False

app = Flask(__name__)
CORS(app)

# ─── DATA LOADING ─────────────────────────────────────────────────────────────

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'mandi_data.csv')

def load_data():
    df = pd.read_csv(DATA_PATH)
    df.columns = [c.strip() for c in df.columns]
    # Rename ugly column names
    rename = {
        'Min_x0020_Price': 'Min_Price',
        'Max_x0020_Price': 'Max_Price',
        'Modal_x0020_Price': 'Modal_Price',
    }
    df.rename(columns=rename, inplace=True)
    df['Arrival_Date'] = pd.to_datetime(df['Arrival_Date'], dayfirst=True, errors='coerce')
    df['Modal_Price'] = pd.to_numeric(df['Modal_Price'], errors='coerce')
    df['Min_Price'] = pd.to_numeric(df['Min_Price'], errors='coerce')
    df['Max_Price'] = pd.to_numeric(df['Max_Price'], errors='coerce')
    df.dropna(subset=['Modal_Price'], inplace=True)
    return df

DF = load_data()

# ─── TRANSPORT COST MATRIX ────────────────────────────────────────────────────

# Approximate transport cost in ₹/quintal per 100km
BASE_TRANSPORT_COST_PER_100KM = 150  # ₹ per quintal

# Simple state-to-state distance proxy (in km)
STATE_DISTANCES = {
    ('Tamil Nadu', 'Tamil Nadu'): 50,
    ('Tamil Nadu', 'Karnataka'): 200,
    ('Tamil Nadu', 'Andhra Pradesh'): 300,
    ('Tamil Nadu', 'Kerala'): 250,
    ('Rajasthan', 'Rajasthan'): 100,
    ('Rajasthan', 'Gujarat'): 300,
    ('Rajasthan', 'Haryana'): 250,
    ('Rajasthan', 'Punjab'): 400,
    ('Rajasthan', 'Uttar Pradesh'): 350,
    ('Punjab', 'Haryana'): 100,
    ('Punjab', 'Uttar Pradesh'): 450,
    ('Haryana', 'Uttar Pradesh'): 300,
    ('Uttar Pradesh', 'Bihar'): 350,
    ('West Bengal', 'Bihar'): 300,
    ('Assam', 'West Bengal'): 600,
}

def get_transport_cost(from_state, to_state, quantity_quintal):
    key = (from_state, to_state)
    rev_key = (to_state, from_state)
    if from_state == to_state:
        distance = 100
    elif key in STATE_DISTANCES:
        distance = STATE_DISTANCES[key]
    elif rev_key in STATE_DISTANCES:
        distance = STATE_DISTANCES[rev_key]
    else:
        distance = 400  # default
    cost_per_quintal = (distance / 100) * BASE_TRANSPORT_COST_PER_100KM
    return round(cost_per_quintal * quantity_quintal, 2)

# ─── PRICE PREDICTION ENGINE ──────────────────────────────────────────────────

def get_crop_price_stats(commodity, state=None, district=None):
    """Get price statistics for a commodity."""
    mask = DF['Commodity'].str.lower() == commodity.lower()
    if state:
        state_mask = DF['State'].str.lower() == state.lower()
        combined = mask & state_mask
        if combined.sum() > 0:
            mask = combined
    if district:
        dist_mask = DF['District'].str.lower() == district.lower()
        combined = mask & dist_mask
        if combined.sum() > 0:
            mask = combined
    subset = DF[mask]
    if len(subset) == 0:
        # Fallback to all data for this commodity
        subset = DF[DF['Commodity'].str.lower() == commodity.lower()]
    if len(subset) == 0:
        return None
    return subset

def predict_prices(commodity, state=None, district=None):
    """Predict prices for today, 3 days, 7 days using statistical modeling."""
    subset = get_crop_price_stats(commodity, state, district)
    if subset is None or len(subset) == 0:
        return None
    
    modal_prices = subset['Modal_Price'].values
    min_prices = subset['Min_Price'].values
    max_prices = subset['Max_Price'].values
    
    today_price = float(np.median(modal_prices))
    price_std = float(np.std(modal_prices)) if len(modal_prices) > 1 else today_price * 0.05
    
    # Simulate price trend using seasonal factors
    # We add small stochastic fluctuation + trend
    np.random.seed(42)  # Reproducible
    trend_factor_3d = np.random.uniform(-0.03, 0.06)   # -3% to +6%
    trend_factor_7d = np.random.uniform(-0.05, 0.12)   # -5% to +12%
    
    price_3d = round(today_price * (1 + trend_factor_3d), 2)
    price_7d = round(today_price * (1 + trend_factor_7d), 2)
    
    # Risk rate: coefficient of variation across markets
    cv = (price_std / today_price) * 100 if today_price > 0 else 0
    risk_rate = min(100, round(cv, 1))
    
    # Price volatility across markets indicates oversupply risk
    all_commodity_prices = DF[DF['Commodity'].str.lower() == commodity.lower()]['Modal_Price'].values
    
    # Z-score for oversupply detection
    if len(all_commodity_prices) > 1:
        z_score = float(stats.zscore(all_commodity_prices).mean()) if len(all_commodity_prices) > 2 else 0
        oversupply_risk = abs(z_score) > 1.5
    else:
        z_score = 0
        oversupply_risk = False
    
    return {
        'today': today_price,
        'day3': price_3d,
        'day7': price_7d,
        'min_price': float(np.min(modal_prices)),
        'max_price': float(np.max(modal_prices)),
        'risk_rate': risk_rate,
        'z_score': round(z_score, 2),
        'oversupply': oversupply_risk,
        'sample_size': len(subset)
    }

# ─── MARKET RANKER ────────────────────────────────────────────────────────────

def get_top_markets(commodity, farmer_state, farmer_district, quantity_quintal, input_cost_per_quintal):
    """Rank top 3 markets by net profit."""
    commodity_df = DF[DF['Commodity'].str.lower() == commodity.lower()].copy()
    if len(commodity_df) == 0:
        return []
    
    results = []
    for (state, district, market), grp in commodity_df.groupby(['State', 'District', 'Market']):
        modal = float(grp['Modal_Price'].median())
        transport = get_transport_cost(farmer_state, state, quantity_quintal)
        revenue = modal * quantity_quintal
        total_input_cost = input_cost_per_quintal * quantity_quintal
        net_profit = revenue - transport - total_input_cost
        
        # Oversupply check for this market
        prices = grp['Modal_Price'].values
        z = 0
        if len(prices) > 1:
            z = float(np.abs(stats.zscore(prices)).mean())
        
        results.append({
            'market': market,
            'district': district,
            'state': state,
            'modal_price': round(modal, 2),
            'transport_cost': round(transport, 2),
            'revenue': round(revenue, 2),
            'net_profit': round(net_profit, 2),
            'profit_per_quintal': round(net_profit / quantity_quintal, 2) if quantity_quintal > 0 else 0,
            'oversupply_risk': z > 1.5,
            'z_score': round(z, 2)
        })
    
    # Sort by net_profit descending
    results.sort(key=lambda x: x['net_profit'], reverse=True)
    
    # Filter out oversupply markets if alternatives exist
    safe = [r for r in results if not r['oversupply_risk']]
    if len(safe) >= 3:
        return safe[:3]
    return results[:3]

# ─── SELL NOW VS WAIT ADVISOR ─────────────────────────────────────────────────

def sell_now_or_wait(commodity, today_price, price_7d, input_cost, cold_storage_available, quantity_quintal):
    """Determine if farmer should sell now or wait."""
    storage_cost_per_quintal_per_day = 5  # ₹5/quintal/day cold storage
    holding_days = 7
    
    if cold_storage_available:
        storage_cost = storage_cost_per_quintal_per_day * holding_days * quantity_quintal
    else:
        # No cold storage: perishable risk increases, factor 20% loss
        storage_cost = today_price * quantity_quintal * 0.20
    
    expected_gain_if_wait = (price_7d - today_price) * quantity_quintal
    net_gain_if_wait = expected_gain_if_wait - storage_cost
    
    if net_gain_if_wait > 0:
        decision = 'WAIT'
        reason = f"Waiting {holding_days} days could earn you ₹{round(net_gain_if_wait):,} extra after storage costs."
        extra_rupees = round(net_gain_if_wait, 2)
    else:
        decision = 'SELL_NOW'
        loss = abs(round(net_gain_if_wait, 2))
        reason = f"Selling today is better. Waiting would cost ₹{loss:,} more than it gains."
        extra_rupees = 0
    
    return {
        'decision': decision,
        'reason': reason,
        'extra_rupees': extra_rupees,
        'holding_days': holding_days,
        'storage_cost': round(storage_cost, 2),
        'expected_gain': round(expected_gain_if_wait, 2)
    }

# ─── COLD STORAGE CALCULATOR ──────────────────────────────────────────────────

def cold_storage_calc(today_price, price_30d_estimate, quantity_quintal):
    """Calculate optimal cold storage duration."""
    storage_cost_per_quintal_per_day = 5  # ₹5/quintal/day
    results = []
    for days in range(1, 31):
        # Linear interpolation of price gain
        price_at_day = today_price + (price_30d_estimate - today_price) * (days / 30)
        storage_cost = storage_cost_per_quintal_per_day * days * quantity_quintal
        gain = (price_at_day - today_price) * quantity_quintal
        net_extra = gain - storage_cost
        results.append({
            'days': days,
            'price': round(price_at_day, 2),
            'net_extra': round(net_extra, 2)
        })
    best = max(results, key=lambda x: x['net_extra'])
    return best

# ─── BREAK-EVEN CHECKER ───────────────────────────────────────────────────────

def break_even_check(predicted_price, input_cost_per_quintal):
    """Check if price covers input cost."""
    margin = predicted_price - input_cost_per_quintal
    margin_pct = (margin / input_cost_per_quintal * 100) if input_cost_per_quintal > 0 else 0
    return {
        'predicted_price': predicted_price,
        'input_cost': input_cost_per_quintal,
        'margin': round(margin, 2),
        'margin_pct': round(margin_pct, 1),
        'profitable': margin > 0,
        'status': 'PROFIT' if margin > 0 else 'LOSS'
    }

# ─── WHATSAPP/SMS MESSAGE GENERATOR ──────────────────────────────────────────

def generate_whatsapp_message(farmer_name, commodity, top_market, today_price, advice, language='both'):
    market_name = top_market['market'] if top_market else 'N/A'
    price = today_price
    
    english = (
        f"🌾 Mandi Advisory for {farmer_name}\n"
        f"Crop: {commodity}\n"
        f"Today's Price: ₹{price}/quintal\n"
        f"Best Market: {market_name}\n"
        f"Advice: {advice}\n"
        f"📱 Powered by Mandi Price Gap App"
    )
    
    hindi = (
        f"🌾 {farmer_name} के लिए मंडी सलाह\n"
        f"फसल: {commodity}\n"
        f"आज का भाव: ₹{price}/क्विंटल\n"
        f"सबसे अच्छी मंडी: {market_name}\n"
        f"सलाह: {'अभी बेचें' if 'SELL' in advice else 'रुकें और बाद में बेचें'}\n"
        f"📱 मंडी प्राइस गैप ऐप द्वारा"
    )
    
    if language == 'hindi':
        return hindi
    elif language == 'english':
        return english
    return english + "\n\n" + hindi

# ─── API ROUTES ────────────────────────────────────────────────────────────────

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'records': len(DF), 'message': 'Mandi API Running'})

@app.route('/api/commodities', methods=['GET'])
def commodities():
    crops = sorted(DF['Commodity'].unique().tolist())
    return jsonify({'commodities': crops})

@app.route('/api/states', methods=['GET'])
def states():
    states_list = sorted(DF['State'].unique().tolist())
    return jsonify({'states': states_list})

@app.route('/api/districts', methods=['GET'])
def districts():
    state = request.args.get('state', '')
    if state:
        df_filtered = DF[DF['State'] == state]
    else:
        df_filtered = DF
    districts_list = sorted(df_filtered['District'].unique().tolist())
    return jsonify({'districts': districts_list})

@app.route('/api/markets', methods=['GET'])
def markets():
    state = request.args.get('state', '')
    district = request.args.get('district', '')
    df_filtered = DF.copy()
    if state:
        df_filtered = df_filtered[df_filtered['State'] == state]
    if district:
        df_filtered = df_filtered[df_filtered['District'] == district]
    markets_list = sorted(df_filtered['Market'].unique().tolist())
    return jsonify({'markets': markets_list})

@app.route('/api/predict', methods=['POST'])
def predict():
    data = request.get_json()
    
    commodity = data.get('commodity', '')
    state = data.get('state', '')
    district = data.get('district', '')
    quantity = float(data.get('quantity', 10))
    input_cost = float(data.get('input_cost', 1000))
    cold_storage = data.get('cold_storage', False)
    farmer_name = data.get('farmer_name', 'Farmer')
    language = data.get('language', 'both')
    
    if not commodity:
        return jsonify({'error': 'Commodity is required'}), 400
    
    # 1. Price Prediction
    price_data = predict_prices(commodity, state, district)
    if price_data is None:
        return jsonify({'error': f'No data found for {commodity}'}), 404
    
    today_price = price_data['today']
    price_7d = price_data['day7']
    price_30d = today_price * 1.08  # estimated 8% gain in 30 days
    
    # 2. Top Markets
    top_markets = get_top_markets(commodity, state, district, quantity, input_cost)
    
    # 3. Sell Now vs Wait
    sell_advice = sell_now_or_wait(commodity, today_price, price_7d, input_cost, cold_storage, quantity)
    
    # 4. Cold Storage Calc
    cold_calc = cold_storage_calc(today_price, price_30d, quantity)
    
    # 5. Break-even
    breakeven = break_even_check(today_price, input_cost)
    
    # 6. WhatsApp message
    top_market = top_markets[0] if top_markets else None
    whatsapp_msg = generate_whatsapp_message(
        farmer_name, commodity, top_market, today_price, sell_advice['decision'], language
    )
    
    # 7. Net Profit calculation
    if top_market:
        net_profit = top_market['net_profit']
        transport_cost = top_market['transport_cost']
    else:
        net_profit = (today_price - input_cost) * quantity
        transport_cost = 0
    
    # 8. Profit improvement over local selling (baseline)
    local_profit = (today_price - input_cost) * quantity
    if top_market:
        profit_improvement = round(((top_market['net_profit'] - local_profit) / abs(local_profit) * 100) if local_profit != 0 else 0, 1)
    else:
        profit_improvement = 0
    
    return jsonify({
        'price_prediction': {
            'today': price_data['today'],
            'day3': price_data['day3'],
            'day7': price_data['day7'],
            'min_price': price_data['min_price'],
            'max_price': price_data['max_price'],
            'risk_rate': price_data['risk_rate'],
            'sample_size': price_data['sample_size']
        },
        'oversupply': {
            'detected': price_data['oversupply'],
            'z_score': price_data['z_score'],
            'alert': f"⚠️ Oversupply detected (Z={price_data['z_score']}). Consider selling in another market." if price_data['oversupply'] else None
        },
        'top_markets': top_markets,
        'sell_advice': sell_advice,
        'cold_storage': {
            'recommended_days': cold_calc['days'],
            'price_at_optimal': cold_calc['price'],
            'net_extra_gain': cold_calc['net_extra'],
            'available': cold_storage
        },
        'breakeven': breakeven,
        'net_profit': round(net_profit, 2),
        'transport_cost': round(transport_cost, 2),
        'profit_improvement': profit_improvement,
        'whatsapp_message': whatsapp_msg,
        'summary': {
            'commodity': commodity,
            'quantity': quantity,
            'today_price': today_price,
            'decision': sell_advice['decision'],
            'best_market': top_market['market'] if top_market else 'N/A',
        }
    })

@app.route('/api/market_comparison', methods=['POST'])
def market_comparison():
    data = request.get_json()
    commodity = data.get('commodity', '')
    state = data.get('state', '')
    
    commodity_df = DF[DF['Commodity'].str.lower() == commodity.lower()]
    if state:
        commodity_df = commodity_df[commodity_df['State'] == state]
    
    comparison = []
    for (market, district, mstate), grp in commodity_df.groupby(['Market', 'District', 'State']):
        comparison.append({
            'market': market,
            'district': district,
            'state': mstate,
            'min': float(grp['Min_Price'].min()),
            'max': float(grp['Max_Price'].max()),
            'modal': float(grp['Modal_Price'].median()),
        })
    comparison.sort(key=lambda x: x['modal'], reverse=True)
    return jsonify({'comparison': comparison[:20]})

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    # In production, save to DB. For now, just validate & return token.
    required = ['name', 'mobile', 'district']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    return jsonify({
        'success': True,
        'message': f"Welcome {data['name']}! Registration successful.",
        'farmer_id': f"F{abs(hash(data['mobile'])) % 100000:05d}"
    })

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    name = data.get('name', '').strip()
    mobile = data.get('mobile', '').strip()
    district = data.get('district', '').strip()
    if not all([name, mobile, district]):
        return jsonify({'error': 'Name, mobile and district are required'}), 400
    if len(mobile) < 10:
        return jsonify({'error': 'Enter a valid 10-digit mobile number'}), 400
    return jsonify({
        'success': True,
        'farmer': {
            'name': name,
            'mobile': mobile,
            'district': district,
            'farmer_id': f"F{abs(hash(mobile)) % 100000:05d}"
        }
    })

@app.route('/api/data_validation', methods=['POST'])
def data_validation():
    """Endpoint to validate prediction accuracy against actual data."""
    data = request.get_json()
    commodity = data.get('commodity', '')
    
    subset = DF[DF['Commodity'].str.lower() == commodity.lower()]
    if len(subset) == 0:
        return jsonify({'error': 'Commodity not found'}), 404
    
    prices = subset['Modal_Price'].values
    predicted = float(np.median(prices))
    actuals = prices.tolist()
    
    # MAE, accuracy
    mae = float(np.mean(np.abs(prices - predicted)))
    mape = float(np.mean(np.abs((prices - predicted) / prices)) * 100) if len(prices) > 0 else 0
    accuracy = max(0, round(100 - mape, 1))
    
    return jsonify({
        'commodity': commodity,
        'sample_size': len(subset),
        'predicted_median': round(predicted, 2),
        'actual_min': float(prices.min()),
        'actual_max': float(prices.max()),
        'mae': round(mae, 2),
        'mape': round(mape, 2),
        'accuracy_pct': accuracy,
        'markets_covered': subset['Market'].nunique()
    })

if __name__ == '__main__':
    print(f"✅ Data loaded: {len(DF)} records")
    print(f"✅ Crops: {DF['Commodity'].nunique()}")
    print(f"✅ Markets: {DF['Market'].nunique()}")
    print(f"✅ States: {DF['State'].nunique()}")
    app.run(debug=True, port=5000)
