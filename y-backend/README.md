<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

# Projekt Y

Backend szyfrowanego komunikatora opartego na protokole Signal. Serwer pełni rolę katalogu kluczy publicznych i kolejki dostarczania. **Nie zna treści wiadomości ani kluczy prywatnych.** Całe szyfrowanie ( na X3DH i Double Ratchet) odbywa się na urządzeniach klientów, a serwer przechowuje wyłącznie klucze publiczne i zaszyfrowane bloby.

## Wykorzystywane technologie

| Element | Technologia |
|---|---|
| Framework | NestJS 11 (adapter Fastify) |
| Język | TypeScript (tryb `strict`) |
| Baza danych | MySQL 8 (InnoDB), surowy SQL przez `mysql2`, bez żadnego ORM |
| Hasła | Argon2id (`@node-rs/argon2`) |
| Limity żądań | `@nestjs/throttler` |
| Konfiguracja | `@nestjs/config` (plik `.env`) |

## Struktura projektu

```
src/
  database/   pool połączeń MySQL i transakcje (withTransaction)
  auth/       rejestracja, logowanie, wylogowanie, AuthGuard, tokeny
  users/      repozytorium użytkowników
  devices/    repozytorium urządzeń
  keys/       signed prekeys, one-time prekeys, prekey bundle
  messages/   kolejka wiadomości: wysyłanie, odbiór, ACK
```

## Project setup

```bash
$ npm install
```

Utwórz plik `.env` w głównym folderze (wzór w `.env.example`):

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=
DB_PASSWORD=
DB_NAME=
```

## API

Endpointy oznaczone jako chronione wymagają nagłówka z tokenem autoryzacyjnym. Token zwracają `register` i `login` (tylko raz). Dane binarne przesyłane są w base64 jako string.

| Metoda | Ścieżka | Dostęp | Opis |
|---|---|---|---|
| POST | `/auth/register` | publiczny | utworzenie konta i pierwszego urządzenia |
| POST | `/auth/login` | publiczny | logowanie, tworzy nowe urządzenie i token |
| POST | `/auth/logout` | chroniony | usuwa token i urządzenie wraz z jego kluczami i kolejką |
| PUT | `/keys` | chroniony | wgranie signed prekey i paczki one-time prekeys |
| GET | `/keys/count` | chroniony | liczba pozostałych one-time prekeys |
| POST | `/keys/username` | chroniony | prekey wszystkich urządzeń użytkownika (`username` w body) |
| POST | `/messages/send` | chroniony | wysłanie wiadomości do wszystkich urządzeń odbiorcy |

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
