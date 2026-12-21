-- Roda só na primeira vez que o volume é criado (docker-entrypoint-initdb.d).
-- Banco separado para os testes de integração, que apagam os dados a cada teste.
CREATE DATABASE rotininha_test OWNER rotininha;
