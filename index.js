
import "cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.0/css/bootstrap.min.css"
        
        // API Configuration
        const API_KEY = 'db4cc9ae149fb181571297961aaa9a34';
        const BASE_URL = 'https://api.openweathermap.org/data/2.5';
        
        // State Management
        let currentWeatherData = null;
        let currentUnit = 'celsius';

        // Logger Class
        class Logger {
            static log(action, data) {
                const timestamp = new Date().toISOString();
                console.log(`[${timestamp}] ${action}:`, data);
            }

            static error(action, error) {
                const timestamp = new Date().toISOString();
                console.error(`[${timestamp}] ERROR - ${action}:`, error);
            }
        }

        // Alert Functions
        function showAlert(message, type = 'info') {
            const alertDiv = document.createElement('div');
            alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
            alertDiv.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            document.getElementById('alertContainer').appendChild(alertDiv);
            
            setTimeout(() => {
                alertDiv.style.opacity = '0';
                setTimeout(() => alertDiv.remove(), 500);
            }, 5000);
        }

        // Loading State
        function setLoading(isLoading) {
            document.getElementById('loading').classList.toggle('show', isLoading);
            document.getElementById('weatherDisplay').classList.toggle('show', !isLoading);
        }

        // Handle Enter Key
        function handleEnter(event) {
            if (event.key === 'Enter') {
                getWeather();
            }
        }

        // Search City
        function searchCity(cityName) {
            document.getElementById('cityInput').value = cityName;
            getWeather();
        }

        // Get Weather Icon
        function getWeatherIcon(weatherMain, weatherId) {
            const iconMap = {
                'Clear': '☀️',
                'Clouds': '☁️',
                'Rain': '🌧️',
                'Drizzle': '🌦️',
                'Thunderstorm': '⛈️',
                'Snow': '❄️',
                'Mist': '🌫️',
                'Smoke': '🌫️',
                'Haze': '🌫️',
                'Fog': '🌫️'
            };
            return iconMap[weatherMain] || '🌤️';
        }

        // Convert Temperature
        function convertTemp(kelvin, unit) {
            if (unit === 'celsius') {
                return Math.round(kelvin - 273.15);
            } else {
                return Math.round((kelvin - 273.15) * 9/5 + 32);
            }
        }

        // Change Temperature Unit
        function changeUnit(unit) {
            currentUnit = unit;
            document.querySelectorAll('.units-toggle button').forEach(btn => {
                btn.classList.remove('active');
            });
            event.target.classList.add('active');

            if (currentWeatherData) {
                displayWeather(currentWeatherData);
            }
        }

        // Fetch Weather Data
        async function getWeather() {
            const city = document.getElementById('cityInput').value.trim();

            if (!city) {
                showAlert('⚠️ Please enter a city name', 'warning');
                return;
            }

            Logger.log('Fetching weather', { city });
            setLoading(true);

            try {
                // Fetch current weather
                const weatherResponse = await fetch(
                    `${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}`
                );

                if (!weatherResponse.ok) {
                    if (weatherResponse.status === 404) {
                        throw new Error('City not found. Please check the spelling and try again.');
                    } else if (weatherResponse.status === 401) {
                        throw new Error('API key error. Please check the API configuration.');
                    } else {
                        throw new Error('Failed to fetch weather data. Please try again later.');
                    }
                }

                const weatherData = await weatherResponse.json();
                currentWeatherData = weatherData;

                Logger.log('Weather data received', weatherData);

                // Fetch 5-day forecast
                const forecastResponse = await fetch(
                    `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}`
                );

                let forecastData = null;
                if (forecastResponse.ok) {
                    forecastData = await forecastResponse.json();
                    Logger.log('Forecast data received', forecastData);
                }

                displayWeather(weatherData, forecastData);
                setLoading(false);
                showAlert('✅ Weather data loaded successfully!', 'success');

            } catch (error) {
                Logger.error('Weather fetch failed', error);
                setLoading(false);
                showAlert(`❌ ${error.message}`, 'danger');
            }
        }

        // Display Weather Data
        function displayWeather(data, forecastData = null) {
            const unitSymbol = currentUnit === 'celsius' ? '°C' : '°F';

            // Main weather display
            document.getElementById('weatherIcon').textContent = getWeatherIcon(data.weather[0].main, data.weather[0].id);
            document.getElementById('location').textContent = `${data.name}, ${data.sys.country}`;
            document.getElementById('temperature').textContent = `${convertTemp(data.main.temp, currentUnit)}${unitSymbol}`;
            document.getElementById('description').textContent = data.weather[0].description;

            // Details
            document.getElementById('feelsLike').textContent = `${convertTemp(data.main.feels_like, currentUnit)}${unitSymbol}`;
            document.getElementById('humidity').textContent = `${data.main.humidity}%`;
            document.getElementById('windSpeed').textContent = `${data.wind.speed} m/s`;
            document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
            document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
            document.getElementById('cloudiness').textContent = `${data.clouds.all}%`;

            // Display forecast if available
            if (forecastData) {
                displayForecast(forecastData);
            }

            document.getElementById('weatherDisplay').classList.add('show');
        }

        // Display 5-Day Forecast
        function displayForecast(forecastData) {
            const forecastContainer = document.getElementById('forecastCards');
            forecastContainer.innerHTML = '';

            // Get one forecast per day (around 12:00)
            const dailyForecasts = forecastData.list.filter(item => 
                item.dt_txt.includes('12:00:00')
            ).slice(0, 5);

            dailyForecasts.forEach(forecast => {
                const date = new Date(forecast.dt * 1000);
                const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
                const unitSymbol = currentUnit === 'celsius' ? '°C' : '°F';
                const temp = convertTemp(forecast.main.temp, currentUnit);
                const icon = getWeatherIcon(forecast.weather[0].main, forecast.weather[0].id);

                const card = document.createElement('div');
                card.className = 'forecast-card';
                card.innerHTML = `
                    <div style="font-weight: 600; margin-bottom: 10px;">${dayName}</div>
                    <div style="font-size: 2.5rem; margin: 10px 0;">${icon}</div>
                    <div style="font-size: 1.3rem; font-weight: bold;">${temp}${unitSymbol}</div>
                    <div style="font-size: 0.9rem; color: #666; margin-top: 5px; text-transform: capitalize;">${forecast.weather[0].description}</div>
                `;
                forecastContainer.appendChild(card);
            });
        }

        // Initialize - Load default city
        window.addEventListener('load', () => {
            Logger.log('Application initialized', { version: '1.0.0' });
            console.log('Weather App loaded successfully!');
            console.log('API Key configured:', API_KEY ? 'Yes' : 'No');
            
            // Load default city
            document.getElementById('cityInput').value = 'London';
            showAlert('👋 Welcome! Search for any city to get weather information.', 'info');
        });
  