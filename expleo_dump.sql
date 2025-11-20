-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: gestion_formation
-- ------------------------------------------------------
-- Server version	8.0.43

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `employes`
--

DROP TABLE IF EXISTS `employes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(255) NOT NULL,
  `prenom` varchar(255) NOT NULL,
  `CBU` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employes`
--

LOCK TABLES `employes` WRITE;
/*!40000 ALTER TABLE `employes` DISABLE KEYS */;
INSERT INTO `employes` VALUES (1,'Laasri','Mohamed','EES'),(2,'Mrabet','Ikhlas','SGA'),(3,'Bakkali','Adil','MPE'),(4,'Laghmich','Sohaib','PCPR'),(5,'Abader','Nour','ME'),(7,'Khamlichi','Farah','EES'),(8,'Zarkik','Aya','SGA'),(9,'Khamich','Lamyae','MPE'),(10,'Kabij','Mohamed','PCPR'),(11,'Ibnmrabet','Ikhlas','ME'),(12,'jamal','nourredine','ME'),(13,'jamal','nourredine','ME'),(14,'jamal','nourredine','ME'),(15,'jamal','nourredine','ME'),(16,'jamal','nourredine','ME'),(17,'nourredine','jamal','ME'),(18,'jamal','nourredine','EES'),(19,'jamal','bout','ME'),(20,'jamal','nourredine','ME'),(21,'jamal','nourredine','ME'),(22,'jamal','nourredine','ME'),(23,'jamal','jamal','ME');
/*!40000 ALTER TABLE `employes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `evaluations`
--

DROP TABLE IF EXISTS `evaluations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `evaluations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `formation_id` int NOT NULL,
  `employe_id` int NOT NULL,
  `commentaire` text,
  `createdBy` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `formation_id` (`formation_id`),
  KEY `employe_id` (`employe_id`),
  CONSTRAINT `evaluations_ibfk_1` FOREIGN KEY (`formation_id`) REFERENCES `formations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `evaluations_ibfk_2` FOREIGN KEY (`employe_id`) REFERENCES `employes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `evaluations`
--

LOCK TABLES `evaluations` WRITE;
/*!40000 ALTER TABLE `evaluations` DISABLE KEYS */;
INSERT INTO `evaluations` VALUES (1,1,1,'','admin@example.com'),(2,1,2,'l\'organisation n etait pas top','admin@example.com'),(3,1,3,'','admin@example.com'),(4,1,4,'l\'application de ces acquis dans notre travail n\'est pas possible','admin@example.com'),(5,1,5,'','admin@example.com'),(6,1,4,'','admin@example.com'),(7,1,7,'','admin@example.com'),(8,1,8,'','admin@example.com'),(9,1,9,'','admin@example.com'),(10,2,10,'','admin@example.com'),(11,4,11,'le formateur n\'était pas expert dans la techno','admin@example.com'),(12,10,22,'','admin@example.com'),(13,10,23,'','admin@example.com');
/*!40000 ALTER TABLE `evaluations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `formations`
--

DROP TABLE IF EXISTS `formations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `formations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `date_formation` date NOT NULL,
  `formateur` varchar(255) NOT NULL,
  `theme` varchar(255) NOT NULL,
  `lieu` varchar(255) NOT NULL,
  `nombre_personnes` int NOT NULL,
  `type_formulaire` int NOT NULL,
  `createdBy` varchar(255) NOT NULL,
  `duree_jour` int DEFAULT '0',
  `duree_heure` int DEFAULT '0',
  `cabinet` varchar(255) DEFAULT '',
  `authorized_emails` json DEFAULT NULL COMMENT 'Liste des emails autorisés pour évaluer/modifier',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `formations`
--

LOCK TABLES `formations` WRITE;
/*!40000 ALTER TABLE `formations` DISABLE KEYS */;
INSERT INTO `formations` VALUES (1,'2025-07-23','Mohamed Bakkali','ISTQB Testing','Expleo Tanger',8,1,'admin@example.com',2,3,'Alpha','[\"user2@example.com\", \"user@example.com\"]'),(2,'2025-07-23','Adil Kassas','Electrical Schematics (Industrial Controls)','Expleo Tanger',11,1,'admin@example.com',0,4,'Beta','[\"user@example.com\", \"user2@example.com\"]'),(3,'2025-07-10','Amine Laamich','Advanced Functional Safety: ISO 26262','Expleo Tanger',15,1,'admin@example.com',3,4,'Teta','[\"user@example.com\", \"user2@example.com\"]'),(4,'2025-07-30','rania lhaj','automobile hybride','expleo maroc',8,0,'admin@example.com',2,0,'Alpha','[\"user@example.com\"]'),(5,'2025-07-31','achraf ghadi','framework Angular','expleo maroc',12,1,'admin@example.com',2,0,'Delta',NULL),(6,'2025-07-31','yousra chahbar','automobile','expleo tanger',5,1,'admin@example.com',1,0,'Alpha',NULL),(7,'2025-08-06','mohamed bakkali','robotique','expleo france',2,0,'user@example.com',5,0,'Rho',NULL),(9,'2025-08-06','mohamed alaoui','robotique robotique','expleo france',5,1,'admin@example.com',2,0,'Alpha',NULL),(10,'2025-09-17','rania lhaj','batterie KJ76T','expleo tanger',5,0,'admin@example.com',0,1,'Teta','[\"user3@examle.com\"]');
/*!40000 ALTER TABLE `formations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questions`
--

DROP TABLE IF EXISTS `questions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `questions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `critere` varchar(255) NOT NULL,
  `code` varchar(50) NOT NULL,
  `texte_question` text NOT NULL,
  `type_formulaire` int NOT NULL COMMENT '1 ou 2',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questions`
--

LOCK TABLES `questions` WRITE;
/*!40000 ALTER TABLE `questions` DISABLE KEYS */;
INSERT INTO `questions` VALUES (1,'A','A01','L\'organisation générale de la formation (invitation, planning, suivi)',1),(2,'A','A02','L’aménagement de la salle et les équipements',1),(3,'A','A03','La pertinence du matériel pédagogique',1),(4,'B','B01','L’atteinte des objectifs pédagogiques',1),(5,'B','B02','La méthode pédagogique est-elle adaptée à vos attentes ?',1),(6,'B','B03','L’intégration d’études de cas ou de mises en situation',1),(7,'B','B04','La durée de la session',1),(8,'C','C01','La maîtrise du contenu par l\'animateur',1),(9,'C','C02','La présentation claire et engageante du contenu',1),(10,'C','C03','L’interaction et la dynamique de groupe pendant la formation',1),(11,'D','D01','L’adaptation du programme aux réalités professionnelles',1),(12,'D','D02','La possibilité d\'appliquer les acquis immédiatement dans votre travail',1),(13,'D','D03','La valeur ajoutée des échanges avec les autres participants',1),(14,'E','E01','Satisfaction globale concernant la formation',1),(15,'Conditions de réalisation','R01','L’information relative à la formation a été complète.',0),(16,'Conditions de réalisation','R02','La durée et le rythme de la formation étaient conformes à ce qui avait été annoncé.',0),(17,'Conditions de réalisation','R03','Les documents annoncés ont bien été remis aux participants.',0),(18,'Conditions de réalisation','R04','Les documents remis ont constitué une aide à l’assimilation des contenus.',0),(19,'Conditions de réalisation','R05','Les contenus de la formation étaient adaptés à mon niveau initial.',0),(20,'Conditions de réalisation','R06','Les conditions matérielles (locaux, restauration, facilité d’accès, etc.) étaient satisfaisantes.',0),(21,'Compétences techniques et pédagogiques','T07','Le formateur dispose des compétences techniques nécessaires.',0),(22,'Compétences techniques et pédagogiques','T08','Le formateur dispose des compétences pédagogiques.',0),(23,'Compétences techniques et pédagogiques','T09','Le formateur a su créer ou entretenir une ambiance agréable dans le groupe en formation.',0),(24,'Compétences techniques et pédagogiques','T10','Les moyens pédagogiques étaient adaptés au contenu de la formation.',0),(25,'Atteinte des objectifs','O11','Les objectifs de la formation correspondent à mes besoins professionnels.',0),(26,'Atteinte des objectifs','O12','Les objectifs recherchés à travers cette formation ont été atteints.',0),(27,'Atteinte des objectifs','O13','D\'une manière générale, cette formation me permettra d\'améliorer mes compétences professionnelles.',0);
/*!40000 ALTER TABLE `questions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reponses`
--

DROP TABLE IF EXISTS `reponses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reponses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `evaluation_id` int NOT NULL,
  `question_id` int NOT NULL,
  `reponse` text NOT NULL,
  PRIMARY KEY (`id`),
  KEY `evaluation_id` (`evaluation_id`),
  KEY `question_id` (`question_id`),
  CONSTRAINT `reponses_ibfk_1` FOREIGN KEY (`evaluation_id`) REFERENCES `evaluations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `reponses_ibfk_2` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=290 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reponses`
--

LOCK TABLES `reponses` WRITE;
/*!40000 ALTER TABLE `reponses` DISABLE KEYS */;
INSERT INTO `reponses` VALUES (43,2,1,'Bon'),(44,2,2,'Excellent'),(45,2,3,'Excellent'),(46,2,4,'Excellent'),(47,2,5,'Excellent'),(48,2,6,'Insuffisant'),(49,2,7,'Suffisante'),(50,2,8,'Excellent'),(51,2,9,'Excellent'),(52,2,10,'Excellent'),(53,2,11,'Excellent'),(54,2,12,'Excellent'),(55,2,13,'Excellent'),(56,2,14,'Excellent'),(57,3,1,'Bon'),(58,3,2,'Moyen'),(59,3,3,'Excellent'),(60,3,4,'Bon'),(61,3,5,'Moyen'),(62,3,6,'Excellent'),(63,3,7,'Trop longue'),(64,3,8,'Excellent'),(65,3,9,'Bon'),(66,3,10,'Moyen'),(67,3,11,'Insuffisant'),(68,3,12,'Insuffisant'),(69,3,13,'Bon'),(70,3,14,'Bon'),(71,4,1,'Insuffisant'),(72,4,2,'Bon'),(73,4,3,'Moyen'),(74,4,4,'Excellent'),(75,4,5,'Bon'),(76,4,6,'Moyen'),(77,4,7,'Trop longue'),(78,4,8,'Bon'),(79,4,9,'Bon'),(80,4,10,'Excellent'),(81,4,11,'Moyen'),(82,4,12,'Insuffisant'),(83,4,13,'Excellent'),(84,4,14,'Bon'),(85,5,1,'Moyen'),(86,5,2,'Excellent'),(87,5,3,'Bon'),(88,5,4,'Excellent'),(89,5,5,'Moyen'),(90,5,6,'Excellent'),(91,5,7,'Suffisante'),(92,5,8,'Excellent'),(93,5,9,'Bon'),(94,5,10,'Moyen'),(95,5,11,'Excellent'),(96,5,12,'Bon'),(97,5,13,'Excellent'),(98,5,14,'Bon'),(99,6,1,'Moyen'),(100,6,2,''),(101,6,3,''),(102,6,4,''),(103,6,5,''),(104,6,6,''),(105,6,7,''),(106,6,8,''),(107,6,9,''),(108,6,10,''),(109,6,11,''),(110,6,12,''),(111,6,13,''),(112,6,14,''),(113,7,1,'Excellent'),(114,7,2,'Bon'),(115,7,3,''),(116,7,4,''),(117,7,5,'Excellent'),(118,7,6,'Bon'),(119,7,7,'Suffisante'),(120,7,8,'Moyen'),(121,7,9,'Excellent'),(122,7,10,'Moyen'),(123,7,11,'Insuffisant'),(124,7,12,'Insuffisant'),(125,7,13,'Excellent'),(126,7,14,'Moyen'),(127,8,1,'Moyen'),(128,8,2,'Insuffisant'),(129,8,3,'Bon'),(130,8,4,'Excellent'),(131,8,5,'Excellent'),(132,8,6,'Bon'),(133,8,7,'Suffisante'),(134,8,8,'Excellent'),(135,8,9,'Bon'),(136,8,10,'Moyen'),(137,8,11,'Bon'),(138,8,12,'Moyen'),(139,8,13,'Bon'),(140,8,14,'Excellent'),(141,9,1,'Bon'),(142,9,2,'Moyen'),(143,9,3,'Moyen'),(144,9,4,'Bon'),(145,9,5,'Moyen'),(146,9,6,'Bon'),(147,9,7,'Trop longue'),(148,9,8,'Moyen'),(149,9,9,'Bon'),(150,9,10,'Bon'),(151,9,11,'Moyen'),(152,9,12,'Moyen'),(153,9,13,'Bon'),(154,9,14,'Moyen'),(169,10,1,'Bon'),(170,10,2,'Bon'),(171,10,3,'Bon'),(172,10,4,'Excellent'),(173,10,5,'Bon'),(174,10,6,'Moyen'),(175,10,7,'Trop courte'),(176,10,8,'Excellent'),(177,10,9,'Bon'),(178,10,10,'Moyen'),(179,10,11,'Moyen'),(180,10,12,'Bon'),(181,10,13,'Moyen'),(182,10,14,'Bon'),(183,11,15,'Moyen'),(184,11,16,'Bon'),(185,11,17,'Moyen'),(186,11,18,'Insuffisant'),(187,11,19,'Bon'),(188,11,20,'Excellent'),(189,11,21,'Moyen'),(190,11,22,'Excellent'),(191,11,23,'Bon'),(192,11,24,'Excellent'),(193,11,25,'Moyen'),(194,11,26,'Bon'),(195,11,27,'Insuffisant'),(237,13,15,'Insuffisant'),(238,13,16,''),(239,13,17,''),(240,13,18,''),(241,13,19,''),(242,13,20,''),(243,13,21,''),(244,13,22,''),(245,13,23,''),(246,13,24,''),(247,13,25,''),(248,13,26,''),(249,13,27,''),(263,12,15,'Moyen'),(264,12,16,'Insuffisant'),(265,12,17,'Insuffisant'),(266,12,18,'Insuffisant'),(267,12,19,''),(268,12,20,''),(269,12,21,''),(270,12,22,''),(271,12,23,''),(272,12,24,''),(273,12,25,''),(274,12,26,''),(275,12,27,''),(276,1,1,'Insuffisant'),(277,1,2,'Moyen'),(278,1,3,'Bon'),(279,1,4,'Bon'),(280,1,5,'Bon'),(281,1,6,'Bon'),(282,1,7,'Trop longue'),(283,1,8,'Excellent'),(284,1,9,'Excellent'),(285,1,10,'Excellent'),(286,1,11,'Bon'),(287,1,12,'Bon'),(288,1,13,'Bon'),(289,1,14,'Bon');
/*!40000 ALTER TABLE `reponses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(255) NOT NULL,
  `prenom` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `motdepasse` varchar(255) NOT NULL,
  `role` enum('admin','user') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (2,'Admin','Principal','admin@example.com','$2b$10$Owhq8uoO5d167nxnqmW2k.VsaXCzW4YcU3pjp23p7SmTE7m2wRc4y','admin'),(3,'Utilisateur','Normal','user@example.com','$2b$10$ThSTunauFQGC5PzeT/AAaOj1vFuDEGHuDPqU2A21qw/rmcDD9HYf6','user'),(4,'user','secondaire','user2@example.com','$2b$10$FuBREppO6BchGdb6D/Ai1uwJNx6VpH0i6CRivdRrVfihLdCwOO2jm','user'),(7,'ibn mrabet','ikhlas','ikhlas@example.com','$2b$10$wMsTMcSkYjTQZWtgvD2rAO2H0pw0FvWo5QfQ9OXddQ5YctwxL9msC','user');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-08-28 10:10:34
