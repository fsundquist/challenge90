-- Ändra datum, namn och enbart värdet i deklarationen v_code.
-- Skapa en kod med: openssl rand -hex 16
do $$
declare
 v_code text := 'BYT-TILL-SLUMPMASSIG-KOD';
begin
 if v_code='BYT-TILL-SLUMPMASSIG-KOD' or char_length(v_code)<24 then
  raise exception 'Ange en egen slumpmässig inbjudningskod (minst 24 tecken).';
 end if;
 insert into public.challenges(name,start_date,invite_hash)
 values ('Vår 90-dagarschallenge','2027-01-01',encode(extensions.digest(v_code,'sha256'),'hex'));
end $$;
