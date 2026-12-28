# Esqueleto e pesos do cavaleiro. Uso: blender -b -P cavaleiro.py -- malha.blend saida.glb
import bpy, sys, numpy as np
from mathutils import Vector as V
fonte, sai = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=fonte)
o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]; o.name='cavaleiro'
for m in list(o.modifiers): o.modifiers.remove(m)
o.vertex_groups.clear(); bpy.ops.object.select_all(action='DESELECT')
arm=bpy.data.armatures.new('esqueleto'); e=bpy.data.objects.new('esqueleto',arm); bpy.context.collection.objects.link(e); bpy.context.view_layer.objects.active=e
bpy.ops.object.mode_set(mode='EDIT')
def osso(n,a,b,pai=None):
    q=arm.edit_bones.new(n); q.head=V(a); q.tail=V(b); q.roll=0
    if pai: q.parent=arm.edit_bones[pai]
osso('quadril',(0,.012,.95),(0,.008,1.06)); osso('coluna1',(0,.008,1.06),(0,.0,1.19),'quadril'); osso('coluna2',(0,0,1.19),(0,.012,1.33),'coluna1'); osso('peito',(0,.012,1.33),(0,.052,1.53),'coluna2')
osso('pescoco',(0,.052,1.53),(0,.022,1.63),'peito'); osso('cabeca',(0,.022,1.63),(0,.0,1.83),'pescoco')
for l,s in (('E',1),('D',-1)):
    osso('ombro'+l,(s*.03,.05,1.49),(s*.175,.066,1.482),'peito'); osso('braco'+l,(s*.175,.066,1.482),(s*.465,.082,1.446),'ombro'+l); osso('antebraco'+l,(s*.465,.082,1.446),(s*.745,.055,1.436),'braco'+l)
    osso('mao'+l,(s*.745,.055,1.436),(s*.845,.040,1.415),'antebraco'+l); osso('dedos'+l,(s*.845,.040,1.415),(s*.895,.036,1.402),'mao'+l); osso('pontas'+l,(s*.895,.036,1.402),(s*.955,.030,1.388),'dedos'+l)
    osso('coxa'+l,(s*.098,.012,.905),(s*.137,.022,.505),'quadril'); osso('canela'+l,(s*.137,.022,.505),(s*.160,.062,.095),'coxa'+l); osso('pe'+l,(s*.160,.062,.095),(s*.176,-.080,.035),'canela'+l); osso('bico'+l,(s*.176,-.080,.035),(s*.186,-.178,.028),'pe'+l)
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); e.select_set(True); bpy.context.view_layer.objects.active=e
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
soma=np.zeros(len(o.data.vertices))
for v in o.data.vertices: soma[v.index]=sum(g.weight for g in v.groups)
print('SEM PESO',int((soma<.01).sum()),'de',len(soma),'grupos',len(o.vertex_groups))
# Braço não puxa o tronco nem a perna do lado oposto: limpa pesos que o calor vazou.
G={g.name:g.index for g in o.vertex_groups}; nome={i:n for n,i in G.items()}
for v in o.data.vertices:
    x,y,z=v.co
    for g in list(v.groups):
        n=nome[g.group]
        if (n[-1]=='E' and x<-.03) or (n[-1]=='D' and x>.03) or (n.startswith(('coxa','canela')) and z>1.04) or (n.startswith(('mao','dedos','pontas','antebraco')) and abs(x)<.38): o.vertex_groups[g.group].remove([v.index])
bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_smooth(group_select_mode='ALL',factor=.5,repeat=2); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL',lock_active=False); bpy.ops.object.mode_set(mode='OBJECT')
# versão leve, para os rivais
l=o.copy(); l.data=o.data.copy(); l.name='cavaleiro_leve'; bpy.context.collection.objects.link(l); bpy.context.view_layer.objects.active=l; bpy.ops.object.select_all(action='DESELECT'); l.select_set(True)
m=l.modifiers.new('d','DECIMATE'); m.ratio=11000/len(l.data.polygons); m.use_collapse_triangulate=True; bpy.ops.object.modifier_move_to_index(modifier='d',index=0); bpy.ops.object.modifier_apply(modifier='d')
for x in (o,l): x.data.materials.clear()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=sai,export_format='GLB',use_selection=True,export_animations=False,export_materials='NONE',export_skins=True,export_yup=True,export_tangents=False)
print('PRONTO',len(o.data.polygons),len(l.data.polygons))
