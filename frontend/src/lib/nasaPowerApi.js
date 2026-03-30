/**
 * NASA POWER API (Prediction Of Worldwide Energy Resources)
 * 
 * O "Meteorologista": Integração vital para cruzar dados espaciais (Satélites)
 * com dados terrestres históricos e em tempo real.
 * Sem custo (Gratuito). Fornecido pela NASA Langley Research Center.
 */

const NASA_POWER_BASE = 'https://power.larc.nasa.gov/api/temporal/daily/point';

/**
 * Busca dados agroclimatológicos diários para um determinado ponto geográfico.
 * 
 * @param {Number} lat - Latitude da Propriedade
 * @param {Number} lon - Longitude da Propriedade
 * @param {String} startDate - YYYYMMDD
 * @param {String} endDate - YYYYMMDD
 * @returns {Promise<Object>} Dados de Clima processados
 */
export const fetchAgroClimateData = async (lat, lon, startDate, endDate) => {
  // Parâmetros (Comunidade AG = Agroclimatology)
  // PRECTOTCORR = Precipitação (mm)
  // T2M = Pressão/Temperatura do ar a 2 metros (°C)
  // RH2M = Umidade Relativa a 2 metros (%)
  // WS2M = Velocidade do Vento a 2 metros (m/s)
  // ALLSKY_SFC_SW_DWN = Radiação Solar Insidente (MJ/m^2/day)
  
  const parameters = 'PRECTOTCORR,T2M,RH2M,WS2M,ALLSKY_SFC_SW_DWN';
  const url = `${NASA_POWER_BASE}?parameters=${parameters}&community=AG&longitude=${lon}&latitude=${lat}&start=${startDate}&end=${endDate}&format=JSON`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('NASA POWER API Error');
    
    const data = await response.json();
    return formatClimateData(data);
  } catch (error) {
    console.error('Falha ao obter dados meteorológicos da NASA:', error);
    return null;
  }
};

/**
 * Utilitário para formatar a resposta massiva da NASA em algo que nossa IA entenda facilmente.
 */
const formatClimateData = (nasaRawData) => {
  if (!nasaRawData || !nasaRawData.properties || !nasaRawData.properties.parameter) return null;
  
  const params = nasaRawData.properties.parameter;
  
  // Extraindo a média do período ou soma total para a IA
  const totalPrecipitation = Object.values(params.PRECTOTCORR).reduce((a, b) => a + (b > -99 ? b : 0), 0);
  const avgTemp = Object.values(params.T2M).filter(v => v > -99).reduce((a, b, _, arr) => a + b / arr.length, 0);
  const avgHumidity = Object.values(params.RH2M).filter(v => v > -99).reduce((a, b, _, arr) => a + b / arr.length, 0);

  return {
    rawTimeSeries: params,
    summary: {
      totalPrecipitationMM: parseFloat(totalPrecipitation.toFixed(2)),
      avgTemperatureC: parseFloat(avgTemp.toFixed(2)),
      avgRelativeHumidity: parseFloat(avgHumidity.toFixed(2))
    },
    droughtRisk: totalPrecipitation < 50 && avgTemp > 30 ? 'HIGH' : 'NORMAL' // Regra heurística simples inicial
  };
};
