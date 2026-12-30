# 1. Overview

## Problem

Someone who has never played chess needs three things: to learn how the pieces move, to practise simple ideas, and to play real games with feedback. This app puts all three on one page, in Vietnamese.

## Audience

Vietnamese-speaking beginners, including children. The teacher character speaks as _thầy_ and addresses the learner as _con_.

## Goals

- Take a learner from zero to a complete, legal game.
- Make every lesson interactive: the learner answers on the board.
- Explain mistakes in plain language.
- Run on phones and desktops with no installation, account or server.

## Non-goals

- Online multiplayer. Two players share one device.
- Competitive strength. The computer is an opponent for beginners.
- Languages other than Vietnamese in the interface.

## Product tour

| Tab                   | Content                                                   |
| --------------------- | --------------------------------------------------------- |
| **Học** (Learn)       | 13 lessons, from the board to promotion                   |
| **Thế cờ** (Puzzles)  | 8 positions with hints                                    |
| **Cùng thầy** (Coach) | A game against the computer with feedback after each move |
| **Chơi** (Play)       | A game against the computer (4 levels) or a friend        |

![Home screen](images/home.png)

| Lesson                              | Coach                             |
| ----------------------------------- | --------------------------------- |
| ![Knight lesson](images/lesson.png) | ![Coached game](images/coach.png) |

## Learner journey

```mermaid
flowchart LR
  S([New visitor]) --> L[Lessons:<br>pieces and rules]
  L --> P[Puzzles:<br>simple tactics]
  P --> C[Coach:<br>games with feedback]
  C --> G[Play:<br>computer or friend]
  C -. stuck on a rule .-> L
```

The order is a suggestion. Every tab is open from the start.

## Lesson types

| Kind    | The learner                             | Completed when                   |
| ------- | --------------------------------------- | -------------------------------- |
| `tour`  | Taps pieces to hear about them          | The first square is tapped       |
| `stars` | Moves White pieces; Black never replies | Every star has been visited      |
| `goal`  | Finds one move                          | The move meets the lesson's goal |

Puzzles use the same goals: `mate`, `take` (a listed move), `castle`, `enpassant` and `promote`.
