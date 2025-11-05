const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Load movies data
let movies = [];
try {
  const moviesData = fs.readFileSync(path.join(__dirname, 'movies.json'), 'utf8');
  movies = JSON.parse(moviesData);
} catch (error) {
  console.error('Error loading movies data:', error);
  movies = [];
}

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Netflix Movie API',
    version: '1.0.0',
    endpoints: {
      '/api/movies': 'Get all movies (supports pagination)',
      '/api/movies/:id': 'Get a specific movie by ID',
      '/api/stats': 'Get collection statistics'
    },
    documentation: {
      pagination: 'Use ?page=1&limit=10 to paginate results',
      example: '/api/movies?page=1&limit=10'
    }
  });
});

// Get all movies with optional pagination
app.get('/api/movies', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;

  const results = {
    total: movies.length,
    page: page,
    limit: limit,
    totalPages: Math.ceil(movies.length / limit),
    data: movies.slice(startIndex, endIndex)
  };

  // Add pagination links
  if (endIndex < movies.length) {
    results.next = {
      page: page + 1,
      limit: limit
    };
  }

  if (startIndex > 0) {
    results.previous = {
      page: page - 1,
      limit: limit
    };
  }

  res.json(results);
});

// Get a specific movie by ID
app.get('/api/movies/:id', (req, res) => {
  const movieId = parseInt(req.params.id);
  const movie = movies.find(m => m.id === movieId);

  if (!movie) {
    return res.status(404).json({
      error: 'Movie not found',
      message: `No movie exists with ID ${movieId}`
    });
  }

  res.json(movie);
});

// Get collection statistics
app.get('/api/stats', (req, res) => {
  const stats = {
    totalMovies: movies.length,
    genres: [...new Set(movies.flatMap(m => m.genre))].sort(),
    averageRating: (movies.reduce((sum, m) => sum + m.rating, 0) / movies.length).toFixed(2),
    releaseYears: {
      earliest: Math.min(...movies.map(m => m.releaseYear)),
      latest: Math.max(...movies.map(m => m.releaseYear))
    },
    languages: [...new Set(movies.map(m => m.language))].sort(),
    maturityRatings: [...new Set(movies.map(m => m.maturityRating))].sort()
  };

  res.json(stats);
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: 'The requested endpoint does not exist. Visit / for API documentation.'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Netflix Movie API is running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} for API documentation`);
  console.log(`Total movies loaded: ${movies.length}`);
});
