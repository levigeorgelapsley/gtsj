# perl serve.pl <folder> <port>: a small web server for the game (nothing is cached), and the go-between for the test page:
# /hold?id waits (up to 80 s) until /go?id&message has been asked for, and /go writes the message to .test/<id>.go
# PUT /put/<name> saves what it is sent as .test/out/<name> (tools/export uses it)
use strict; use IO::Socket::INET; $SIG{CHLD}='IGNORE'; my ($root,$port)=@ARGV; my $d="$root/.test";
my %t=(html=>'text/html; charset=utf-8',js=>'text/javascript; charset=utf-8',css=>'text/css',json=>'application/json',webmanifest=>'application/manifest+json',webp=>'image/webp',png=>'image/png',mp3=>'audio/mpeg',m4a=>'audio/mp4',md=>'text/plain; charset=utf-8');
my $s=IO::Socket::INET->new(LocalAddr=>'127.0.0.1',LocalPort=>$port,Listen=>64,ReuseAddr=>1) or die "port $port: $!";
while(1){ my $c=$s->accept or next; my $p=fork(); if($p){close $c;next} close $s; binmode $c;
 my $l=<$c>; my $len=0; while(my $h=<$c>){$len=$1 if $h=~/^content-length: (\d+)/i; last if $h=~/^\r?\n$/} my ($m,$u)=split / /,$l||''; $u//='/';
 if($u=~m{^/go\?(\w+)&?(\S*)}){ my($i,$b)=($1,$2); $b=~s/%(..)/chr hex $1/ge; open my $f,'>:raw',"$d/$i.tmp"; print $f $b; close $f; rename "$d/$i.tmp","$d/$i.go"; print $c "HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n"; close $c; exit }
 if($m eq "PUT"&&$u=~m{^/put/([\w.-]+)$}){ my $n=$1; mkdir "$d/out"; open my $f,">:raw","$d/out/$n.tmp"; my $k=$len; while($k>0){ my $r=read $c,my $b,$k>65536?65536:$k; last if !$r; print $f $b; $k-=$r } close $f; rename "$d/out/$n.tmp","$d/out/$n" if !$k; print $c "HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n"; close $c; exit }
 if($u=~m{^/hold\?(\w+)}){ my $i=$1; for(1..160){ last if -e "$d/$i.go"; select undef,undef,undef,0.5 } print $c "HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n"; close $c; exit }
 $u=~s/\?.*//; $u=~s/%([0-9a-f]{2})/chr hex $1/gie; $u.='index.html' if $u=~m{/$};
 if($u=~/\.\./||!open(my $f,'<:raw',"$root$u")){print $c "HTTP/1.1 404 NF\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"} else {local $/; my $b=<$f>; my($e)=$u=~/\.(\w+)$/; print $c "HTTP/1.1 200 OK\r\nContent-Type: ".($t{$e||''}||'application/octet-stream')."\r\nCache-Control: no-store\r\nContent-Length: ".length($b)."\r\nConnection: close\r\n\r\n".$b}
 close $c; exit }
