-- phpMyAdmin SQL Dump
-- version 6.0.0-dev+20260526.9a43c2e222
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 07, 2026 at 12:32 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `projekt-y`
--

-- --------------------------------------------------------

--
-- Table structure for table `auth_tokens`
--

CREATE TABLE `auth_tokens` (
  `token_hash` binary(32) NOT NULL,
  `device_pk` bigint UNSIGNED NOT NULL,
  `created_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_polish_ci;

-- --------------------------------------------------------

--
-- Table structure for table `devices`
--

CREATE TABLE `devices` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` int UNSIGNED NOT NULL,
  `device_id` smallint UNSIGNED NOT NULL,
  `registration_id` smallint UNSIGNED NOT NULL COMMENT '14 losowych bitów Signala',
  `identity_key_public` binary(33) NOT NULL,
  `device_name` varbinary(256) DEFAULT NULL COMMENT 'encrypted',
  `push_type` tinyint UNSIGNED NOT NULL COMMENT '1 FCM, 2 APN, 3 Brak',
  `push_token` varchar(512) CHARACTER SET armscii8 COLLATE armscii8_general_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_polish_ci;

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

CREATE TABLE `messages` (
  `id` bigint UNSIGNED NOT NULL,
  `recipient_device_pk` bigint UNSIGNED NOT NULL,
  `sender_device_pk` bigint UNSIGNED DEFAULT NULL,
  `message_guid` binary(16) NOT NULL,
  `message_type` tinyint UNSIGNED NOT NULL,
  `flags` tinyint UNSIGNED NOT NULL,
  `ciphertext` mediumblob NOT NULL,
  `created_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_polish_ci;

-- --------------------------------------------------------

--
-- Table structure for table `one_time_prekeys`
--

CREATE TABLE `one_time_prekeys` (
  `device_pk` bigint UNSIGNED NOT NULL,
  `key_id` int UNSIGNED NOT NULL,
  `public_key` binary(33) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_polish_ci;

-- --------------------------------------------------------

--
-- Table structure for table `signed_prekeys`
--

CREATE TABLE `signed_prekeys` (
  `device_pk` bigint UNSIGNED NOT NULL,
  `key_id` int UNSIGNED NOT NULL,
  `public_key` binary(33) NOT NULL,
  `signature` binary(64) NOT NULL,
  `created_at` datetime(3) NOT NULL,
  `is_active` tinyint(1) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_polish_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `uid` int UNSIGNED NOT NULL,
  `username` varchar(16) COLLATE utf8mb3_polish_ci NOT NULL,
  `auth_hash` varbinary(255) NOT NULL,
  `created_at` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_polish_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `auth_tokens`
--
ALTER TABLE `auth_tokens`
  ADD PRIMARY KEY (`token_hash`);

--
-- Indexes for table `devices`
--
ALTER TABLE `devices`
  ADD PRIMARY KEY (`id`) USING BTREE,
  ADD UNIQUE KEY `user_id_uq` (`user_id`,`device_id`) USING BTREE,
  ADD UNIQUE KEY `uq_user_device` (`user_id`,`device_id`);

--
-- Indexes for table `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`,`recipient_device_pk`) USING BTREE,
  ADD KEY `idx_recipient` (`recipient_device_pk`,`id`);

--
-- Indexes for table `one_time_prekeys`
--
ALTER TABLE `one_time_prekeys`
  ADD PRIMARY KEY (`device_pk`,`key_id`);

--
-- Indexes for table `signed_prekeys`
--
ALTER TABLE `signed_prekeys`
  ADD PRIMARY KEY (`device_pk`,`key_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`uid`) USING BTREE,
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `devices`
--
ALTER TABLE `devices`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `messages`
--
ALTER TABLE `messages`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `uid` int UNSIGNED NOT NULL AUTO_INCREMENT;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
