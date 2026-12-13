# Configuração de Administradores

Este documento explica como configurar os diferentes níveis de acesso ao sistema.

## Tipos de Acesso

### 1. Super Admin (super_admin)
- Acesso total ao sistema
- Pode visualizar todos os participantes de todas as igrejas
- Pode editar e excluir qualquer participante
- Tem acesso aos filtros completos (nome, igreja, status)

### 2. Líder de Igreja (church_admin)
- Acesso restrito à sua igreja
- Pode visualizar apenas participantes da sua igreja
- Pode anexar comprovantes de pagamento
- Pode editar e excluir participantes da sua igreja
- Filtro limitado (apenas por nome)

### 3. Tesoureiro (treasurer)
- Pode visualizar todos os participantes de todas as igrejas
- Pode visualizar comprovantes de pagamento
- Pode confirmar ou recusar pagamentos
- Não pode editar ou excluir participantes
- Tem acesso aos filtros completos

## Como Criar um Administrador

### Passo 1: Encontrar o ID do Usuário

1. Acesse o Supabase Dashboard
2. Vá em Authentication > Users
3. Encontre o usuário desejado
4. Copie o UUID do usuário (coluna `id`)

### Passo 2: Executar o SQL

Acesse o SQL Editor no Supabase e execute um dos comandos abaixo:

#### Para criar um Super Admin:
```sql
INSERT INTO user_roles (user_id, role)
VALUES ('COLE_O_UUID_AQUI', 'super_admin');
```

#### Para criar um Líder de Igreja:
```sql
INSERT INTO user_roles (user_id, role, church)
VALUES ('COLE_O_UUID_AQUI', 'church_admin', 'NOME_DA_IGREJA');
```

**Importante:** O nome da igreja deve ser EXATAMENTE igual a um dos valores abaixo:
- ADEAGUA
- AD Sede Santos
- AD Jardim Castelo
- AD Macuco
- AD Santa Cruz
- AD Morro São Bento
- AD Piratininga
- AD Gonzaga
- AD Embaré
- AD Areia Branca
- AD Ponta da Praia
- Outra

#### Para criar um Tesoureiro:
```sql
INSERT INTO user_roles (user_id, role)
VALUES ('COLE_O_UUID_AQUI', 'treasurer');
```

## Exemplos Práticos

### Exemplo 1: Criar um Super Admin
```sql
INSERT INTO user_roles (user_id, role)
VALUES ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'super_admin');
```

### Exemplo 2: Criar um Líder da AD Sede Santos
```sql
INSERT INTO user_roles (user_id, role, church)
VALUES ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'church_admin', 'AD Sede Santos');
```

### Exemplo 3: Criar um Tesoureiro
```sql
INSERT INTO user_roles (user_id, role)
VALUES ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'treasurer');
```

## Verificar Roles Existentes

Para ver todos os usuários com roles configuradas:
```sql
SELECT 
  ur.user_id,
  ur.role,
  ur.church,
  u.email
FROM user_roles ur
LEFT JOIN auth.users u ON u.id = ur.user_id
ORDER BY ur.role, ur.church;
```

## Remover um Role

Para remover o acesso de um usuário:
```sql
DELETE FROM user_roles
WHERE user_id = 'COLE_O_UUID_AQUI';
```

## Status dos Participantes

O sistema trabalha com 3 status:
- **Inscrito**: Participante cadastrado, sem comprovante
- **Pendente**: Líder anexou comprovante, aguardando confirmação do tesoureiro
- **Confirmado**: Tesoureiro confirmou o pagamento

## Fluxo de Trabalho

1. Participante se inscreve (status: Inscrito)
2. Líder anexa comprovante de pagamento (status: Pendente)
3. Tesoureiro visualiza e confirma/recusa:
   - Se confirmar: status vira "Confirmado"
   - Se recusar: status volta para "Inscrito" e líder pode enviar novo comprovante
