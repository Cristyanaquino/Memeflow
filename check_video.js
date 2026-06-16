import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://belwfxsurxkrwyygvfla.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJlbHdmeHN1cnhrcnd5eWd2ZmxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk5MDUzNzUsImV4cCI6MjA1NTQ4MTM3NX0.BHQe_8cIEY0YCIbFqPSDrU-yZfXJ_FJDrLkjpYNGHRE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkVideo() {
  console.log('Verificando vídeo "malevola"...\n');
  
  // Get video details
  const { data: video, error } = await supabase
    .from('videos')
    .select('*')
    .eq('title', 'malevola')
    .single();

  if (error) {
    console.error('Erro ao buscar vídeo:', error);
    return;
  }

  console.log('Vídeo encontrado:');
  console.log(`  ID: ${video.id}`);
  console.log(`  Título: ${video.title}`);
  console.log(`  user_id: ${video.user_id}`);
  console.log(`  Status: ${video.status}`);
  console.log(`  Created at: ${video.created_at}\n`);

  // Get user who owns this video
  const { data: owner } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', video.user_id)
    .single();

  if (owner) {
    console.log('Proprietário do vídeo:');
    console.log(`  ID: ${owner.id}`);
    console.log(`  Nome: ${owner.full_name}`);
    console.log(`  Username: ${owner.username}\n`);
  }

  // Get Jojo's profile
  const { data: jojo } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', 'Jojo')
    .single();

  if (jojo) {
    console.log('Perfil de Jojo:');
    console.log(`  ID: ${jojo.id}`);
    console.log(`  Nome: ${jojo.full_name}`);
    console.log(`  Username: ${jojo.username}\n`);
  }

  console.log('DIAGNÓSTICO:');
  if (video.user_id === jojo.id) {
    console.log('❌ PROBLEMA CONFIRMADO: O vídeo "malevola" está associado a Jojo');
    console.log('   mas deveria estar associado a Cristyan!');
  } else {
    console.log('✓ O vídeo está corretamente associado a outro usuário');
    console.log('  O problema pode estar no filtro de visualização');
  }
}

checkVideo().catch(console.error);
