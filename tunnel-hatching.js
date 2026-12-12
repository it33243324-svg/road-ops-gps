(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KPMAPTunnelHatching=api;})(typeof window!=='undefined'?window:globalThis,()=>{
  // Paint in road coordinates, not map-wide diagonal tiles. Every stripe crosses
  // the ribbon at 45 degrees even when the road turns north or curves.
  function prepare(points){
    const nodes=[];let length=0;
    for(const p of points){const x=Number(p.x??p[0]),y=Number(p.y??p[1]);if(!Number.isFinite(x)||!Number.isFinite(y))continue;
      const last=nodes.at(-1);if(last){const distance=Math.hypot(x-last.x,y-last.y);if(distance<.001)continue;length+=distance;}
      nodes.push({x,y,at:length});
    }
    function at(distance,offset){
      if(nodes.length<2)return nodes[0]||{x:0,y:0};
      distance=Math.max(0,Math.min(length,distance));let low=1,high=nodes.length-1;
      while(low<high){const middle=(low+high)>>1;if(nodes[middle].at<distance)low=middle+1;else high=middle;}
      const a=nodes[low-1],b=nodes[low],span=b.at-a.at,t=(distance-a.at)/span,dx=(b.x-a.x)/span,dy=(b.y-a.y)/span;
      return{x:a.x+(b.x-a.x)*t-dy*offset,y:a.y+(b.y-a.y)*t+dx*offset};
    }
    return{length,at};
  }
  function path(road,width,pitch,phase=0){
    if(road.length<.001||width<=0||pitch<=0)return '';
    const half=width/2,first=-Math.ceil(half/pitch)-1,last=Math.ceil((road.length+half)/pitch)+1,out=[];
    const format=p=>p.x.toFixed(2)+' '+p.y.toFixed(2);
    for(let i=first;i<=last;i++){
      const center=i*pitch+phase,lo=Math.max(0,Math.min(road.length,center-half)),hi=Math.max(0,Math.min(road.length,center+half));
      // Clip longitudinally at both portals. Invisible stripes retain identical
      // command counts so native SVG d animation can interpolate without jumps.
      const samples=[lo,(lo+hi)/2,hi].map(distance=>road.at(distance,Math.max(-half,Math.min(half,distance-center))));
      out.push('M'+format(samples[0])+'L'+format(samples[1])+'L'+format(samples[2]));
    }
    return out.join('');
  }
  return{prepare,path};
});
