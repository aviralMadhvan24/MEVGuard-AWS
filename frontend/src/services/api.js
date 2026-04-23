import axios from 'axios';

const API_URL = 'https://7mvu8rjww6.execute-api.ap-south-1.amazonaws.com/default/get_alerts';

export const fetchAlerts = async () => {
  try {
    const response = await axios.get(API_URL);
    return response.data;
  } catch (error) {
    console.error('Error fetching alerts:', error);
    return [];
  }
};
