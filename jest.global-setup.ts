// Setting process.env.TZ inside a test file does not change the time zone: Jest gives each test a copy of process.env.
export default function globalSetup() {
  process.env.TZ = 'America/Sao_Paulo';
}
