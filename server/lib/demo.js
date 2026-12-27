/**
 * Қонаққа арналған мысал дерек: бос экранның орнына үш апталық шынайы жұмыс
 * көрінісі. Бәрі `is_sample` белгісімен жазылады, сондықтан қолданушы оны бір
 * басумен өшіре алады да, өзі қосқан жазбалары қалады.
 *
 * Дерек кездейсоқ емес, тұрақты: тест те, скриншот та бірдей нәтиже көреді.
 */
import { translate } from './i18n.js'

const PROJECTS = ['demo.project.website', 'demo.project.mobile', 'demo.project.internal']

/** due — бүгіннен бастап санағандағы күн; null — мерзімі жоқ. */
const TASKS = [
  { key: 'homepage', project: 0, estimate: 960, priority: 1, due: 2 },
  { key: 'onboarding', project: 1, estimate: 780, priority: 2, due: 5 },
  { key: 'invoice', project: 2, estimate: 60, priority: 1, due: 0 },
  { key: 'push', project: 1, estimate: 480, priority: 2, due: 9 },
  { key: 'audit', project: 2, estimate: 240, priority: 3, due: null },
  { key: 'research', project: 0, estimate: 360, priority: 2, due: null, done: true },
]

/** [неше күн бұрын, басталуы (минут, түн ортасынан), ұзақтығы, тапсырма] */
const at = (hours, minutes = 0) => hours * 60 + minutes
const ENTRIES = [
  [0, at(9, 10), 50, 0],
  [1, at(9, 5), 95, 0], [1, at(11), 45, 1], [1, at(14, 30), 60, 3],
  [2, at(9, 30), 80, 1], [2, at(11, 10), 55, 0],
  [3, at(9), 110, 0], [3, at(11, 5), 40, 4], [3, at(15), 75, 1],
  [4, at(10), 70, 3], [4, at(13, 30), 35, 4],
  [5, at(9, 15), 90, 0], [5, at(11), 60, 1],
  [6, at(10, 20), 45, 1],
  [8, at(9), 85, 5], [8, at(10, 45), 50, 1],
  [9, at(9, 40), 75, 5], [9, at(14), 40, 3],
  [10, at(9, 10), 100, 0], [10, at(11, 20), 30, 4],
  [12, at(10), 65, 5],
  [15, at(9, 20), 80, 5], [15, at(11, 15), 45, 1],
  [16, at(9, 50), 70, 1],
  [18, at(10, 5), 55, 5],
]

/** `client` — ашық транзакциядағы байланыс: дерек не толық түседі, не мүлдем түспейді. */
export async function seedDemo(client, userId, { lang, timeZone }) {
  const t = (key) => translate(lang, key)

  const projectIds = []
  for (const key of PROJECTS) {
    const { rows } = await client.query(
      'INSERT INTO projects (user_id, name, is_sample) VALUES ($1, $2, true) RETURNING id',
      [userId, t(key)],
    )
    projectIds.push(rows[0].id)
  }

  const taskIds = []
  for (const task of TASKS) {
    const { rows } = await client.query(
      `INSERT INTO tasks (user_id, project_id, title, estimate_minutes, priority,
                          due_date, done, completed_at, is_sample)
       VALUES ($1, $2, $3, $4, $5,
               (now() AT TIME ZONE $6)::date + $7::int,
               $8, CASE WHEN $8 THEN now() - interval '8 days' END, true)
       RETURNING id`,
      [
        userId, projectIds[task.project], t(`demo.task.${task.key}`), task.estimate,
        task.priority, timeZone, task.due, Boolean(task.done),
      ],
    )
    taskIds.push(rows[0].id)
  }

  // Бүгінгі жазба әлі келмеген уақытқа түссе, өткізіп жібереміз: болашақта
  // аяқталған жұмыс болмайды.
  await client.query(
    `INSERT INTO time_entries (user_id, task_id, started_at, ended_at, seconds)
     SELECT $1, task_id, started_at, started_at + make_interval(mins => minutes), minutes * 60
       FROM (
         SELECT e.task_id, e.minutes,
                (date_trunc('day', now() AT TIME ZONE $2)
                  - make_interval(days => e.days_ago)
                  + make_interval(mins => e.start_minute)) AT TIME ZONE $2 AS started_at
           FROM unnest($3::int[], $4::int[], $5::int[], $6::int[])
                AS e(days_ago, start_minute, minutes, task_id)
       ) AS planned
      WHERE started_at + make_interval(mins => minutes) <= now()`,
    [
      userId, timeZone,
      ENTRIES.map((e) => e[0]), ENTRIES.map((e) => e[1]),
      ENTRIES.map((e) => e[2]), ENTRIES.map((e) => taskIds[e[3]]),
    ],
  )
}
