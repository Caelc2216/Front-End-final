create schema if not exists astrotype;

create table if not exists astrotype.players (
    id serial primary key,
    display_name varchar(255) not null,
    created_at timestamp default current_timestamp,
    google_id varchar(255) unique not null,
    avatar_url text
);

create table if not exists astrotype.matches (
    id serial primary key,
    player1_id int references astrotype.players(id),
    player2_id int references astrotype.players(id),
    player1_score int default 0,
    player2_score int default 0,
    difficulty varchar(255) not null,
    winner_id int references astrotype.players(id),
    ended_at timestamp,
    end_reason varchar(255),
    winner_slot smallint check (winner_slot in (1, 2)),
    created_at timestamp default current_timestamp
);

create table if not exists astrotype.sessions (
    token varchar(64) primary key,
    player_id int not null references astrotype.players(id) on delete cascade,
    created_at timestamptz default current_timestamp
);