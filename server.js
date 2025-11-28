const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const app = express();

// 1. DB 연결 설정 (본인 환경에 맞게 수정 필수)
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      // 본인 MySQL 아이디
    password: '1234',  // 본인 MySQL 비밀번호
    database: 'board_db'
});

db.connect((err) => {
    if (err) throw err;
    console.log('MySQL Connected...');
});

// 2. 미들웨어 설정
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(bodyParser.urlencoded({ extended: false }));

// 3. 라우트(기능) 구현

// (1) 목록 표시, 페이지 네비게이션, 제목 검색
app.get('/', (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = 10; // 페이지당 10개
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let sql = 'SELECT * FROM posts';
    let countSql = 'SELECT count(*) as count FROM posts';
    let params = [];

    if (search) {
        sql += ' WHERE title LIKE ?';
        countSql += ' WHERE title LIKE ?';
        params.push(`%${search}%`);
    }

    sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    db.query(countSql, search ? [`%${search}%`] : [], (err, countResult) => {
        if (err) throw err;
        const totalPosts = countResult[0].count;
        const totalPages = Math.ceil(totalPosts / limit);

        db.query(sql, params, (err, results) => {
            if (err) throw err;
            res.render('index', { 
                posts: results, 
                currentPage: page, 
                totalPages: totalPages,
                search: search 
            });
        });
    });
});

// (2) 글쓰기 페이지
app.get('/write', (req, res) => {
    res.render('write');
});

// (3) 게시물 추가
app.post('/write', (req, res) => {
    const { title, author, content } = req.body;
    db.query('INSERT INTO posts (title, author, content) VALUES (?, ?, ?)', 
    [title, author, content], (err) => {
        if (err) throw err;
        res.redirect('/');
    });
});

// (4) 목록 클릭 시 본문 표시 및 조회수 증가
app.get('/post/:id', (req, res) => {
    const id = req.params.id;
    // 조회수 증가
    db.query('UPDATE posts SET views = views + 1 WHERE id = ?', [id], (err) => {
        if (err) throw err;
        // 상세 내용 조회
        db.query('SELECT * FROM posts WHERE id = ?', [id], (err, result) => {
            if (err) throw err;
            res.render('detail', { post: result[0] });
        });
    });
});

// (5) 수정 페이지
app.get('/edit/:id', (req, res) => {
    const id = req.params.id;
    db.query('SELECT * FROM posts WHERE id = ?', [id], (err, result) => {
        if (err) throw err;
        res.render('edit', { post: result[0] });
    });
});

// (6) 게시물 수정
app.post('/edit/:id', (req, res) => {
    const id = req.params.id;
    const { title, content } = req.body;
    db.query('UPDATE posts SET title = ?, content = ? WHERE id = ?', 
    [title, content, id], (err) => {
        if (err) throw err;
        res.redirect(`/post/${id}`);
    });
});

// (7) 게시물 삭제
app.get('/delete/:id', (req, res) => {
    const id = req.params.id;
    db.query('DELETE FROM posts WHERE id = ?', [id], (err) => {
        if (err) throw err;
        res.redirect('/');
    });
});

app.listen(3000, () => {
    console.log('Server started on port 3000');
});