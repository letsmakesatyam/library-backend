const express = require('express');
const path = require('path');
const { open } = require('sqlite');
const sqlite3 = require('sqlite3');
const cors = require('cors');


const app = express();
app.use(express.json());
app.use(cors());

const dbPath = path.join(__dirname, 'moviesData.db');
let db = null;

// Initialize DB and Server
const initializeDBAndServer = async () => {
  try {
    db = await open({ filename: dbPath, driver: sqlite3.Database });

    // Create tables if they don't exist
    await db.run(`
      CREATE TABLE IF NOT EXISTS director(
        director_id INTEGER PRIMARY KEY AUTOINCREMENT,
        director_name TEXT
      );
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS movie(
        movie_id INTEGER PRIMARY KEY AUTOINCREMENT,
        director_id INTEGER,
        movie_name TEXT,
        lead_actor TEXT,
        FOREIGN KEY(director_id) REFERENCES director(director_id)
      );
    `);

    // Insert sample directors if table empty
    const directorsCount = await db.get(`SELECT COUNT(*) as count FROM director;`);
    if (directorsCount.count === 0) {
      await db.run(`INSERT INTO director(director_name) VALUES ('Christopher Nolan');`);
      await db.run(`INSERT INTO director(director_name) VALUES ('Steven Spielberg');`);
    }

    app.listen(3000, () => {
      console.log('Server started at http://localhost:3000/movies/');
    });
  } catch (error) {
    console.log(`DB Error: ${error.message}`);
    process.exit(-1);
  }
};

initializeDBAndServer();

// --- CRUD APIs ---

// Get all movies
app.get('/movies/', async (req, res) => {
  const movies = await db.all(`SELECT movie_id AS movieId, movie_name AS movieName FROM movie;`);
  res.send(movies);
});

// Get movie by ID
app.get('/movies/:movieId/', async (req, res) => {
  const { movieId } = req.params;
  const movie = await db.get(`SELECT * FROM movie WHERE movie_id = ?;`, [movieId]);
  if (movie) {
    res.send({
      movieId: movie.movie_id,
      directorId: movie.director_id,
      movieName: movie.movie_name,
      leadActor: movie.lead_actor,
    });
  } else {
    res.status(404).send({ error: "Movie not found" });
  }
});

// Add movie
app.post('/movies/', async (req, res) => {
  const { directorId, movieName, leadActor } = req.body;
  await db.run(
    `INSERT INTO movie(director_id, movie_name, lead_actor) VALUES (?, ?, ?);`,
    [directorId, movieName, leadActor]
  );
  res.send('Movie Successfully Added');
});

// Update movie
app.put('/movies/:movieId', async (req, res) => {
  const { movieId } = req.params;
  const { directorId, movieName, leadActor } = req.body;
  await db.run(
    `UPDATE movie SET director_id = ?, movie_name = ?, lead_actor = ? WHERE movie_id = ?;`,
    [directorId, movieName, leadActor, movieId]
  );
  res.send('Movie Details Updated');
});

// Delete movie
app.delete('/movies/:movieId', async (req, res) => {
  const { movieId } = req.params;
  await db.run(`DELETE FROM movie WHERE movie_id = ?;`, [movieId]);
  res.send('Movie Removed');
});

// Get all directors
app.get('/directors/', async (req, res) => {
  const directors = await db.all(`SELECT director_id AS directorId, director_name AS directorName FROM director;`);
  res.send(directors);
});

// Get all movies by director
app.get('/directors/:directorId/movies/', async (req, res) => {
  const { directorId } = req.params;
  const movies = await db.all(`SELECT movie_name AS movieName FROM movie WHERE director_id = ?;`, [directorId]);
  res.send(movies);
});

module.exports = app;
