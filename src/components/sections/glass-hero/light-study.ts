// Sweep the lower corner of the G through space. Its long horizontal,
// 45-degree cut and vertical return define the cross section of every fold.
export const lightStudy = `
float gauss(float d,float w){float x=d/w;return exp2(-x*x);}
float roundMax(float a,float b,float r){
  float h=max(r-abs(a-b),0.);
  return max(a,b)+h*h/(4.*r);
}
vec3 studioLight(vec2 point,float t,vec2 aim,float travel){
  float tilt=.065*sin(t*.33)+.05*aim.x;
  float c=cos(tilt),s=sin(tilt);
  vec2 p=mat2(c,-s,s,c)*point;
  p+=vec2(-.04*aim.x,.04*aim.y+.1*travel);
  // Left edge, mitre, and base. Project the section at a grazing angle.
  float corner=roundMax(-p.x-.39,-p.y-.32,.15);
  float face=roundMax(corner,(-p.x-p.y)*.7071,.11);
  float arc=p.x-p.y;
  float scan=.44*sin(.52*t)+aim.x*.16+travel*.5;
  float drift=.032*cos(.37*t)-.025*aim.y;
  float z=face+.034*arc*arc+drift;
  float ridge=(z+.064)*15.5;
  float rib=fract(ridge)-.5;
  float roll=.55+.45*cos(6.2831853*(rib+.19));
  float light=gauss(arc-scan,.52)+.65*gauss(arc+.72+scan*.6,.27);
  float falloff=gauss(z,.45);
  float shadow=.23+.77*smoothstep(-.46,-.12,rib);
  float line=gauss(rib+.32,.027+fwidth(ridge)*.6);
  float fill=gauss(rib+.22,.115);
  vec3 metal=vec3(.82,.84,.87);
  vec3 surface=vec3(.029,.028,.027);
  surface+=metal*falloff*(.02+.23*roll*shadow*light+.155*line*light+.048*fill*light);
  float highlight=gauss(z-.12-.07*sin(.55*t),.13)*gauss(arc+.4*scan,.86);
  surface+=vec3(.66,.26,.10)*highlight*(.14+.63*fill+.71*line);
  surface+=vec3(.87,.86,.84)*gauss(z+.14-.18*scan,.085)*(.23*fill+.27*line+.04)*light;
  return surface;
}
`;
