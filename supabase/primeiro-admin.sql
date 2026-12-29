-- Rode DEPOIS de criar o seu usuário em Supabase > Authentication > Users > Add user.
-- Troque o e-mail abaixo pelo e-mail que você cadastrou.
insert into admins (user_id, email, role)
select id, email, 'dono' from auth.users where lower(email) = lower('SEU-EMAIL@exemplo.com');
