package com.hostel.DormLaundry.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.net.URI;

@Configuration
public class DataSourceConfig {

    private static final Logger log = LoggerFactory.getLogger(DataSourceConfig.class);

    @Value("${DATABASE_URL:#{null}}")
    private String databaseUrl;

    @Value("${spring.datasource.url:jdbc:postgresql://localhost:5432/dormlaundry_db}")
    private String defaultUrl;

    @Value("${spring.datasource.username:postgres}")
    private String defaultUsername;

    @Value("${spring.datasource.password:ankita}")
    private String defaultPassword;

    @Bean
    @Primary
    public DataSource dataSource() {
        HikariConfig config = new HikariConfig();

        if (databaseUrl != null && !databaseUrl.isBlank()) {
            log.info("Detected DATABASE_URL environment variable (Render / Cloud deployment). Configuring DataSource...");
            try {
                // If the URL starts with postgres:// or postgresql://, parse credentials and convert to JDBC format
                String parseTarget = databaseUrl;
                if (parseTarget.startsWith("postgres://")) {
                    parseTarget = parseTarget.replaceFirst("postgres://", "http://");
                } else if (parseTarget.startsWith("postgresql://")) {
                    parseTarget = parseTarget.replaceFirst("postgresql://", "http://");
                }

                if (parseTarget.startsWith("http://")) {
                    URI uri = new URI(parseTarget);
                    String userInfo = uri.getUserInfo();
                    if (userInfo != null && userInfo.contains(":")) {
                        String[] parts = userInfo.split(":", 2);
                        config.setUsername(parts[0]);
                        config.setPassword(parts[1]);
                    } else if (userInfo != null) {
                        config.setUsername(userInfo);
                    }

                    String host = uri.getHost();
                    int port = uri.getPort() == -1 ? 5432 : uri.getPort();
                    String path = uri.getPath();
                    String jdbcUrl = "jdbc:postgresql://" + host + ":" + port + path;
                    if (uri.getQuery() != null && !uri.getQuery().isBlank()) {
                        jdbcUrl += "?" + uri.getQuery();
                    }
                    config.setJdbcUrl(jdbcUrl);
                    log.info("Successfully converted DATABASE_URL to JDBC URL for host: {}:{}", host, port);
                } else {
                    config.setJdbcUrl(databaseUrl.startsWith("jdbc:") ? databaseUrl : "jdbc:" + databaseUrl);
                    if (defaultUsername != null && !defaultUsername.isBlank()) {
                        config.setUsername(defaultUsername);
                    }
                    if (defaultPassword != null && !defaultPassword.isBlank()) {
                        config.setPassword(defaultPassword);
                    }
                }
            } catch (Exception e) {
                log.warn("Could not parse DATABASE_URL as URI, using with jdbc: prefix: {}", e.getMessage());
                config.setJdbcUrl(databaseUrl.startsWith("jdbc:") ? databaseUrl : "jdbc:" + databaseUrl);
                config.setUsername(defaultUsername);
                config.setPassword(defaultPassword);
            }
        } else {
            log.info("Using standard spring.datasource.url configuration: {}", defaultUrl);
            config.setJdbcUrl(defaultUrl);
            config.setUsername(defaultUsername);
            config.setPassword(defaultPassword);
        }

        config.setDriverClassName("org.postgresql.Driver");
        config.setMaximumPoolSize(10);
        config.setMinimumIdle(2);
        config.setIdleTimeout(300000);
        config.setConnectionTimeout(20000);

        return new HikariDataSource(config);
    }
}
