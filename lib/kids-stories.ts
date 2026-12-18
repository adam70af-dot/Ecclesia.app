import type { LanguageCode } from "@/lib/languages";

export type KidsStory = {
  title: string;
  passage: string;
  text: string;
};

type KidsStoryKey =
  | "david-and-lion"
  | "noah-and-ark"
  | "daniel-and-lions"
  | "jonah-and-great-fish";

const stories: Record<KidsStoryKey, Record<LanguageCode, KidsStory>> = {
  "david-and-lion": {
    PL: {
      title: "Dawid i odważne serce",
      passage: "1 Samuela 17, 34–37",
      text: "Zanim Dawid został królem, opiekował się owcami swojego ojca. Spędzał z nimi całe dni na zielonych wzgórzach. Znał każdą owieczkę i pilnował, by żadna się nie zgubiła. Czasem w pobliżu pojawiało się niebezpieczeństwo. Dawid opowiedział później, że gdy lew lub niedźwiedź porywał jagnię, ruszał mu na pomoc i ratował owcę. Nie był największy ani najsilniejszy, ale miał odważne serce i ufał, że Bóg jest z nim.\n\nPewnego dnia Dawid przyszedł odwiedzić swoich braci. Usłyszał, że potężny wojownik wystraszył cały obóz. Ludzie nie wiedzieli, co zrobić. Dawid przypomniał sobie, jak Bóg pomagał mu troszczyć się o owce. Zrozumiał, że odwaga nie oznacza braku strachu. To robienie tego, co dobre, nawet kiedy się boimy, i proszenie Boga o pomoc. Historia Dawida zachęca nas, byśmy zauważali tych, którzy potrzebują opieki, i nie zapominali, że możemy być odważni w małych, codziennych sprawach.",
    },
    EN: {
      title: "David and the brave heart",
      passage: "1 Samuel 17:34–37",
      text: "Before David became king, he cared for his father's sheep. He spent long days with them on the hills, knew the flock well, and made sure no lamb wandered away. Sometimes danger came near. David later told how he had faced a lion or a bear when one carried off a lamb. He went after the animal and rescued the sheep. David was not the biggest or strongest person, but he had a brave heart and trusted that God was with him.\n\nOne day David visited his brothers and heard that a mighty warrior had frightened the whole camp. Nobody knew what to do. David remembered how God had helped him protect the sheep. He understood that courage does not mean never feeling afraid. It means choosing what is right, even when we feel worried, and asking God for help. David's story invites us to notice people who need care and to remember that we can show courage in small, everyday moments.",
    },
    UK: {
      title: "Давид і сміливе серце",
      passage: "1 Самуїла 17:34–37",
      text: "Перш ніж стати царем, Давид доглядав за вівцями свого батька. Він проводив із ними довгі дні на пагорбах, знав кожну вівцю й стежив, щоб жодна не загубилася. Іноді поруч з’являлася небезпека. Давид розповідав, що, коли лев або ведмідь хапав ягня, він ішов за звіром і рятував вівцю. Давид не був найбільшим чи найсильнішим, але мав відважне серце й довіряв, що Бог поруч.\n\nОдного дня Давид прийшов до братів і почув, що могутній воїн налякав увесь табір. Ніхто не знав, що робити. Давид згадав, як Бог допомагав йому берегти отару. Він зрозумів: сміливість не означає ніколи не боятися. Це означає обирати добро, навіть коли хвилюєшся, і просити Бога про допомогу. Історія Давида нагадує нам помічати тих, кому потрібна турбота, і бути відважними у щоденних справах.",
    },
    DE: {
      title: "David und sein mutiges Herz",
      passage: "1. Samuel 17, 34–37",
      text: "Bevor David König wurde, kümmerte er sich um die Schafe seines Vaters. Lange Tage verbrachte er mit ihnen auf den Hügeln. Er kannte die Herde und passte auf, dass kein Lamm verloren ging. Manchmal kam Gefahr in die Nähe. David erzählte später, dass er einem Löwen oder Bären nachging, wenn das Tier ein Lamm forttrug, und das Schaf rettete. David war nicht der Größte oder Stärkste, aber er hatte ein mutiges Herz und vertraute darauf, dass Gott bei ihm war.\n\nEines Tages besuchte David seine Brüder. Er hörte, dass ein mächtiger Kämpfer das ganze Lager erschreckt hatte. Niemand wusste, was zu tun war. David erinnerte sich daran, wie Gott ihm beim Beschützen der Schafe geholfen hatte. Er verstand: Mut bedeutet nicht, niemals Angst zu haben. Mut heißt, das Richtige zu tun, auch wenn man sich Sorgen macht, und Gott um Hilfe zu bitten. Davids Geschichte lädt uns ein, auf Menschen zu achten, die Fürsorge brauchen, und im Alltag mutig zu sein.",
    },
    ES: {
      title: "David y un corazón valiente",
      passage: "1 Samuel 17:34–37",
      text: "Antes de ser rey, David cuidaba las ovejas de su padre. Pasaba largos días con ellas en las colinas, conocía al rebaño y se aseguraba de que ningún cordero se perdiera. A veces se acercaba el peligro. David contó que, cuando un león o un oso se llevaba un cordero, él iba tras el animal y rescataba la oveja. David no era el más grande ni el más fuerte, pero tenía un corazón valiente y confiaba en que Dios estaba con él.\n\nUn día, David fue a visitar a sus hermanos y oyó que un poderoso guerrero había asustado a todo el campamento. Nadie sabía qué hacer. David recordó cómo Dios le había ayudado a cuidar de las ovejas. Comprendió que ser valiente no significa no sentir miedo. Significa elegir lo correcto aunque estemos preocupados y pedir ayuda a Dios. Su historia nos anima a cuidar de quienes lo necesitan y a mostrar valor en las pequeñas cosas de cada día.",
    },
    FR: {
      title: "David et son cœur courageux",
      passage: "1 Samuel 17.34–37",
      text: "Avant de devenir roi, David gardait les moutons de son père. Il passait de longues journées avec eux dans les collines, connaissait son troupeau et veillait à ce qu’aucun agneau ne s’égare. Parfois, le danger approchait. David raconta qu’il poursuivait le lion ou l’ours qui emportait un agneau et qu’il sauvait la brebis. David n’était ni le plus grand ni le plus fort, mais il avait du courage et faisait confiance à Dieu.\n\nUn jour, David rendit visite à ses frères et entendit qu’un puissant guerrier avait effrayé tout le camp. Personne ne savait quoi faire. David se rappela comment Dieu l’avait aidé à protéger les moutons. Il comprit que le courage ne signifie pas ne jamais avoir peur. C’est choisir le bien même quand on est inquiet et demander l’aide de Dieu. Son histoire nous invite à prendre soin de ceux qui en ont besoin et à faire preuve de courage dans les petits gestes de chaque jour.",
    },
    IT: {
      title: "Davide e il cuore coraggioso",
      passage: "1 Samuele 17:34–37",
      text: "Prima di diventare re, Davide si prendeva cura delle pecore di suo padre. Trascorreva con loro lunghe giornate sulle colline, conosceva il gregge e faceva attenzione che nessun agnellino si perdesse. A volte si avvicinava un pericolo. Davide raccontò che inseguiva il leone o l’orso che portava via un agnello e salvava la pecora. Non era il più grande né il più forte, ma aveva un cuore coraggioso e si fidava di Dio.\n\nUn giorno Davide andò a trovare i suoi fratelli e sentì che un potente guerriero aveva spaventato tutto il campo. Nessuno sapeva cosa fare. Davide ricordò come Dio lo aveva aiutato a proteggere le pecore. Capì che essere coraggiosi non significa non avere mai paura. Significa scegliere il bene anche quando siamo preoccupati e chiedere aiuto a Dio. La sua storia ci invita a prenderci cura di chi ne ha bisogno e a mostrare coraggio nelle piccole cose di ogni giorno.",
    },
    PT: {
      title: "David e o coração corajoso",
      passage: "1 Samuel 17:34–37",
      text: "Antes de se tornar rei, David cuidava das ovelhas do pai. Passava longos dias com elas nas colinas, conhecia o rebanho e não deixava nenhum cordeirinho perder-se. Às vezes, o perigo aproximava-se. David contou que perseguia o leão ou o urso que levava um cordeiro e salvava a ovelha. Não era o maior nem o mais forte, mas tinha um coração corajoso e confiava em Deus.\n\nUm dia, David foi visitar os irmãos e ouviu que um guerreiro poderoso tinha assustado todo o acampamento. Ninguém sabia o que fazer. David lembrou-se de como Deus o ajudara a proteger as ovelhas. Percebeu que ser corajoso não significa nunca sentir medo. Significa escolher o que é certo, mesmo quando estamos preocupados, e pedir ajuda a Deus. A história de David convida-nos a cuidar de quem precisa e a mostrar coragem nas pequenas coisas de cada dia.",
    },
    KO: {
      title: "다윗과 용감한 마음",
      passage: "사무엘상 17:34–37",
      text: "다윗은 왕이 되기 전에 아버지의 양들을 돌보았어요. 언덕에서 양들과 긴 시간을 보내며 한 마리 한 마리 살폈고, 어린 양이 길을 잃지 않게 지켰어요. 때로는 위험한 동물이 가까이 왔어요. 다윗은 사자나 곰이 어린 양을 물고 가면 뒤쫓아가 양을 구했다고 나중에 이야기했어요. 다윗은 가장 크거나 힘센 사람은 아니었지만 용감한 마음을 가졌고 하나님이 함께하신다고 믿었어요.\n\n어느 날 다윗은 형들을 만나러 갔다가 힘센 전사가 온 진영을 두렵게 했다는 말을 들었어요. 사람들은 어떻게 해야 할지 몰랐어요. 다윗은 하나님께서 양들을 지키도록 도와주셨던 일을 떠올렸어요. 용기는 무서움을 전혀 느끼지 않는 것이 아니라는 걸 알았지요. 걱정될 때도 옳은 일을 선택하고 하나님께 도움을 구하는 것이 용기예요. 다윗의 이야기는 돌봄이 필요한 사람을 살피고, 매일의 작은 일에서도 용기를 내라고 알려줘요.",
    },
    CSB: {
      title: "Dawid ë òdwôżné serce",
      passage: "1 Samuela 17, 34–37",
      text: "Jak Dawid jesz nie béł królewã, òpiekòwôł sã òwcama swòjegò tatë. Długé dnie spãdzôł z nimi na górkach. Znoł swòjã trzodã ë pilowôł, abë żódnô òwca nie zgasła. Czasã przëchòdzyło niebezpiekò. Dawid òpòwiôdôł, że czej lwi abò niedzwiedz zabierôł jagniã, òn szedł za nim ë ratuwôł òwcã. Nie béł nôwiãkszi ani nôsiliészi, ale miôł òdwôżné serce ë wierzëł, że Bóg je z nim.\n\nRôz Dawid przëszedł do swòjich bracynów ë ùsłëszôł, że mòcny wòjôk nastrasził całi òbóz. Lëdze nie wiedzelë, co zrobic. Dawid wspòmniôł, jak Bóg pòmógł mù strzec òwców. Zrozmiôł, że òdwôga nie òznôczô, że nigle sã nie bòjimë. To wëbranié dobregò, téż czej sã niepòkòjimë, ë proszenié Boga ò pòmòc. Je gòstité, bë òpiekòwac sã jinszima ë bëc òdwôżnym w małëch, codniowëch sprawach.",
    },
    RU: {
      title: "Давид и храброе сердце",
      passage: "1 Царств 17:34–37",
      text: "До того как стать царём, Давид заботился об овцах своего отца. Он проводил с ними долгие дни на холмах, знал всё стадо и следил, чтобы ни один ягнёнок не потерялся. Иногда рядом появлялась опасность. Давид рассказывал, что, когда лев или медведь уносил ягнёнка, он гнался за зверем и спасал овцу. Давид не был самым большим или сильным, но у него было храброе сердце, и он доверял Богу.\n\nОднажды Давид пришёл навестить братьев и услышал, что могучий воин напугал весь лагерь. Никто не знал, что делать. Давид вспомнил, как Бог помогал ему заботиться об овцах. Он понял: храбрость не означает, что совсем не страшно. Это значит поступать правильно, даже когда тревожно, и просить Бога о помощи. История Давида учит нас заботиться о тех, кому нужна поддержка, и проявлять смелость в небольших повседневных делах.",
    },
    JA: {
      title: "ダビデと勇気ある心",
      passage: "サムエル記上 17:34–37",
      text: "ダビデは王になる前、父親の羊を世話していました。丘で羊たちと長い一日を過ごし、一匹一匹をよく知って、迷子にならないよう見守っていました。時には危険が近づきました。ダビデは後に、ライオンや熊が子羊を連れ去ろうとした時、追いかけて羊を助けたと話しました。ダビデは一番大きくも強くもありませんでしたが、勇気ある心を持ち、神が共にいてくださると信じていました。\n\nある日、兄たちを訪ねたダビデは、強い戦士が陣営のみんなを怖がらせていると聞きました。人々はどうすればよいか分かりません。ダビデは、神が羊を守るのを助けてくださったことを思い出しました。勇気とは、決して怖くならないことではありません。不安な時にも正しいことを選び、神に助けを願うことです。この物語は、助けを必要とする人を大切にし、毎日の小さな場面でも勇気を持つよう教えてくれます。",
    },
  },
  "noah-and-ark": {
    PL: {
      title: "Noe, arka i tęczowa obietnica",
      passage: "1 Mojżeszowa 6–9",
      text: "Noe kochał Boga i starał się postępować dobrze. Pewnego dnia Bóg poprosił go o zbudowanie wielkiej arki. Noe posłuchał, chociaż zadanie było ogromne i wymagało wiele pracy. Gdy arka była gotowa, Noe, jego rodzina i zwierzęta znaleźli w niej bezpieczne miejsce. Do środka weszły zwierzęta małe i duże: ptaki, które trzepotały skrzydłami, oraz zwierzęta, które stąpały ciężko po pokładzie.\n\nPadał deszcz, a arka unosiła się na wodzie. Noe i jego rodzina cierpliwie czekali i troszczyli się o zwierzęta. Po wielu dniach woda zaczęła opadać. Noe wypuścił ptaka, by sprawdził, czy ziemia jest już sucha. W końcu wszyscy mogli wyjść na świeże powietrze. Na niebie pojawiła się piękna tęcza. Była znakiem Bożej obietnicy i przypomnieniem, że po trudnym czasie przychodzą nowe początki. Historia Noego mówi nam o zaufaniu, cierpliwości i trosce o innych.",
    },
    EN: {
      title: "Noah, the ark, and a promise in the sky",
      passage: "Genesis 6–9",
      text: "Noah loved God and tried to do what was right. One day God asked him to build a great ark. Noah listened, even though the task was enormous and took a lot of work. When the ark was ready, Noah, his family, and the animals found a safe place inside. Small and large animals climbed aboard: birds fluttered their wings, while heavier animals walked slowly across the deck.\n\nRain fell, and the ark floated on the water. Noah and his family waited patiently and cared for the animals. After many days, the water began to go down. Noah sent out a bird to see whether the ground was dry. At last, everyone could step into the fresh air again. A beautiful rainbow appeared in the sky. It was a sign of God's promise and a reminder that new beginnings can come after difficult times. Noah's story teaches us about trust, patience, and caring for one another.",
    },
    UK: {
      title: "Ной, ковчег і обіцянка в небі",
      passage: "Буття 6–9",
      text: "Ной любив Бога й намагався чинити добро. Одного дня Бог попросив його збудувати великий ковчег. Ной послухався, хоча це було величезне й нелегке завдання. Коли ковчег був готовий, Ной, його родина та тварини знайшли там безпечне місце. На борт зайшли малі й великі тварини: птахи тріпотіли крилами, а важкі звірі повільно ступали по палубі.\n\nПішов дощ, і ковчег поплив по воді. Ной та його родина терпляче чекали й дбали про тварин. Через багато днів вода почала спадати. Ной випустив птаха, щоб перевірити, чи земля вже суха. Нарешті всі змогли вийти на свіже повітря. У небі з’явилася прекрасна веселка. Вона стала знаком Божої обіцянки й нагадуванням, що після важкого часу може початися щось нове. Історія Ноя вчить нас довіряти, бути терплячими та піклуватися одне про одного.",
    },
    DE: {
      title: "Noah, die Arche und ein Versprechen am Himmel",
      passage: "1. Mose 6–9",
      text: "Noah liebte Gott und bemühte sich, das Richtige zu tun. Eines Tages bat Gott ihn, eine große Arche zu bauen. Noah hörte auf Gott, obwohl die Aufgabe riesig war und viel Arbeit bedeutete. Als die Arche fertig war, fanden Noah, seine Familie und die Tiere darin einen sicheren Platz. Kleine und große Tiere kamen an Bord: Vögel flatterten mit den Flügeln, und schwere Tiere gingen langsam über das Deck.\n\nEs regnete, und die Arche schwamm auf dem Wasser. Noah und seine Familie warteten geduldig und kümmerten sich um die Tiere. Nach vielen Tagen sank das Wasser. Noah schickte einen Vogel aus, um zu prüfen, ob der Boden trocken war. Schließlich konnten alle wieder frische Luft atmen. Am Himmel erschien ein wunderschöner Regenbogen. Er erinnerte an Gottes Versprechen und daran, dass nach schwierigen Zeiten ein neuer Anfang kommen kann. Noahs Geschichte erzählt von Vertrauen, Geduld und Fürsorge füreinander.",
    },
    ES: {
      title: "Noé, el arca y una promesa en el cielo",
      passage: "Génesis 6–9",
      text: "Noé amaba a Dios e intentaba hacer el bien. Un día, Dios le pidió que construyera un arca enorme. Noé obedeció, aunque era una tarea inmensa y requería mucho trabajo. Cuando el arca estuvo lista, Noé, su familia y los animales encontraron allí un lugar seguro. Subieron animales grandes y pequeños: los pájaros movían sus alas y los animales más pesados caminaban despacio por la cubierta.\n\nLlovió y el arca flotó sobre el agua. Noé y su familia esperaron con paciencia y cuidaron de los animales. Después de muchos días, el agua empezó a bajar. Noé envió un ave para comprobar si la tierra estaba seca. Por fin todos pudieron salir a respirar aire fresco. En el cielo apareció un arcoíris precioso. Era una señal de la promesa de Dios y un recuerdo de que, después de un tiempo difícil, puede comenzar algo nuevo. La historia de Noé nos habla de confianza, paciencia y cuidado mutuo.",
    },
    FR: {
      title: "Noé, l’arche et une promesse dans le ciel",
      passage: "Genèse 6–9",
      text: "Noé aimait Dieu et cherchait à faire le bien. Un jour, Dieu lui demanda de construire une grande arche. Noé l’écouta, même si ce travail était immense et demandait beaucoup d’efforts. Quand l’arche fut prête, Noé, sa famille et les animaux y trouvèrent un endroit sûr. Des animaux petits et grands montèrent à bord : les oiseaux battaient des ailes et les animaux plus lourds avançaient lentement sur le pont.\n\nLa pluie tomba et l’arche flotta sur l’eau. Noé et sa famille attendirent patiemment et prirent soin des animaux. Après de nombreux jours, l’eau commença à baisser. Noé envoya un oiseau pour vérifier si la terre était sèche. Enfin, tous purent respirer l’air frais dehors. Un magnifique arc-en-ciel apparut dans le ciel. Il rappelait la promesse de Dieu et qu’un nouveau départ peut venir après une période difficile. L’histoire de Noé nous parle de confiance, de patience et d’attention aux autres.",
    },
    IT: {
      title: "Noè, l’arca e una promessa nel cielo",
      passage: "Genesi 6–9",
      text: "Noè amava Dio e cercava di fare ciò che era giusto. Un giorno Dio gli chiese di costruire una grande arca. Noè ascoltò, anche se il compito era enorme e richiedeva tanto lavoro. Quando l’arca fu pronta, Noè, la sua famiglia e gli animali trovarono un posto sicuro al suo interno. Salirono animali grandi e piccoli: gli uccelli agitavano le ali e gli animali più pesanti camminavano lentamente sul ponte.\n\nPioveva e l’arca galleggiava sull’acqua. Noè e la sua famiglia aspettarono con pazienza e si presero cura degli animali. Dopo molti giorni l’acqua cominciò a ritirarsi. Noè mandò fuori un uccello per scoprire se la terra fosse asciutta. Finalmente tutti poterono respirare aria fresca. Nel cielo apparve un bellissimo arcobaleno. Era il segno della promessa di Dio e ricordava che dopo un periodo difficile può iniziare qualcosa di nuovo. La storia di Noè parla di fiducia, pazienza e cura reciproca.",
    },
    PT: {
      title: "Noé, a arca e uma promessa no céu",
      passage: "Génesis 6–9",
      text: "Noé amava Deus e procurava fazer o que era certo. Um dia, Deus pediu-lhe que construísse uma grande arca. Noé escutou, embora a tarefa fosse enorme e desse muito trabalho. Quando a arca ficou pronta, Noé, a sua família e os animais encontraram nela um lugar seguro. Entraram animais pequenos e grandes: as aves batiam as asas e os animais mais pesados caminhavam devagar pelo convés.\n\nChoveu, e a arca flutuou sobre a água. Noé e a família esperaram com paciência e cuidaram dos animais. Depois de muitos dias, a água começou a baixar. Noé enviou uma ave para descobrir se a terra já estava seca. Finalmente, todos puderam respirar ar fresco. No céu apareceu um lindo arco-íris. Era um sinal da promessa de Deus e lembrava que, depois de um tempo difícil, pode começar algo novo. A história de Noé fala de confiança, paciência e cuidado uns com os outros.",
    },
    KO: {
      title: "노아와 방주, 하늘의 약속",
      passage: "창세기 6–9장",
      text: "노아는 하나님을 사랑하고 바르게 살려고 노력했어요. 어느 날 하나님께서 큰 방주를 만들라고 하셨어요. 해야 할 일이 아주 많았지만 노아는 말씀을 따랐어요. 방주가 완성되자 노아와 가족, 여러 동물은 그 안에서 안전한 곳을 찾았어요. 작고 큰 동물들이 올라탔어요. 새들은 날개를 퍼덕였고 몸집이 큰 동물들은 갑판을 천천히 걸었어요.\n\n비가 내리고 방주는 물 위에 떠 있었어요. 노아와 가족은 동물들을 돌보며 참을성 있게 기다렸어요. 많은 날이 지나자 물이 조금씩 줄어들었어요. 노아는 땅이 말랐는지 살펴보려고 새를 보냈어요. 마침내 모두가 밖으로 나와 신선한 공기를 마실 수 있었어요. 하늘에는 아름다운 무지개가 나타났어요. 무지개는 하나님의 약속을 보여 주고, 힘든 시간이 지나면 새로운 시작이 올 수 있다고 알려 주었어요. 노아의 이야기는 믿음과 인내, 서로를 돌보는 마음을 가르쳐 줘요.",
    },
    CSB: {
      title: "Noe, archa ë obietnica na niebie",
      passage: "Genesis 6–9",
      text: "Noe kòchôł Boga ë starał sã robic to, co je dobré. Rôz Bóg pòproszył gò ò ùdbùdowanié wiôldżi arce. Noe pòsłëchnął, chòc to bëło wiôldżé zadanié ë wiele robòtë. Czej archa bëła hotowô, Noe, jegò rodzëzna ë zwierzãta nalazłë w ni bezpieczné môlce. Weszłë tam môłé ë wiôldżé zwierzãta: ptôchë trzepòtałë skrzidłama, a wiãkszé zwierzãta pòmału szłë pò pòkładze.\n\nPadôł dżdż ë archa płënãła pò wòdze. Noe ë jegò rodzëzna cierpliwie czëkelë ë òpiekòwelë sã zwierzãtama. Pò wiele dniach wòda zaczãła òpòdać. Noe wëpùscył ptôcha, żebë òbaczëc, czë zemiô je ju suchô. Nareszce wszëtcë mòglë wëńc na swieżi aër. Na niebie pòjawiła sã piãknô tęcza. Przëpòminôła ò Bòżi obietnice ë ò tim, że pò trudnym czasu mòże zacząc sã cos nowégò. Historia Noego ùczë nas wierzëc, bëc cierpliwima ë òpiekòwac sã drëgim.",
    },
    RU: {
      title: "Ной, ковчег и обещание в небе",
      passage: "Бытие 6–9",
      text: "Ной любил Бога и старался поступать правильно. Однажды Бог попросил его построить большой ковчег. Ной послушался, хотя это было огромной и трудной работой. Когда ковчег был готов, Ной, его семья и животные нашли там безопасное место. На борт поднялись большие и маленькие животные: птицы махали крыльями, а тяжёлые звери медленно шагали по палубе.\n\nШёл дождь, и ковчег плыл по воде. Ной с семьёй терпеливо ждали и заботились о животных. Через много дней вода начала спадать. Ной выпустил птицу, чтобы узнать, высохла ли земля. Наконец все смогли выйти на свежий воздух. В небе появилась красивая радуга. Она была знаком Божьего обещания и напоминала, что после трудного времени может начаться что-то новое. История Ноя рассказывает о доверии, терпении и заботе друг о друге.",
    },
    JA: {
      title: "ノアと箱舟、空に見えた約束",
      passage: "創世記 6–9章",
      text: "ノアは神を愛し、正しいことをしようとしていました。ある日、神は大きな箱舟を造るようノアに頼みました。とても大変な仕事でしたが、ノアは神の言葉に従いました。箱舟ができると、ノアと家族、そして動物たちは中に安全な場所を見つけました。小さな動物も大きな動物も乗り込みました。鳥は羽をぱたぱたさせ、大きな動物は甲板をゆっくり歩きました。\n\n雨が降り、箱舟は水の上に浮かびました。ノアたちは動物の世話をしながら、辛抱強く待ちました。何日もたつと水が引き始めました。ノアは地面が乾いたか確かめるため、鳥を外へ送りました。やがてみんなは外に出て、新鮮な空気を吸うことができました。空には美しい虹がかかりました。それは神の約束のしるしであり、つらい時のあとには新しい始まりが来ると教えてくれました。ノアの物語は、信頼と忍耐、そして互いを大切にする心を伝えます。",
    },
  },
  "daniel-and-lions": {
    PL: {
      title: "Daniel i spokojna odwaga",
      passage: "Daniela 6",
      text: "Daniel mieszkał daleko od swojej ojczyzny, ale nie zapomniał o Bogu. Był uczciwy, mądry i pomagał królowi, dlatego inni urzędnicy zaczęli mu zazdrościć. Wymyślili podstępne prawo, które miało sprawić, że Daniel przestanie się modlić. Daniel wiedział, że może mieć kłopoty, a jednak nadal rozmawiał z Bogiem. Nie robił tego na pokaz. Modlitwa była ważną częścią jego dnia.\n\nKról bardzo lubił Daniela, lecz nie mógł zmienić podpisanego prawa. Daniel został zamknięty w jaskini z lwami. Król martwił się o przyjaciela przez całą noc. Bóg ochronił Daniela, a rano król z radością zobaczył, że nic mu się nie stało. Daniel wyszedł z jaskini bezpieczny. Ta historia nie mówi, że nigdy nie spotkają nas trudności. Przypomina, że możemy ufać Bogu, być uczciwi i pozostać wierni temu, co dobre, nawet kiedy inni wybierają inaczej.",
    },
    EN: {
      title: "Daniel and quiet courage",
      passage: "Daniel 6",
      text: "Daniel lived far from his homeland, but he did not forget God. He was honest, wise, and helpful to the king, so some officials grew jealous. They made a tricky rule meant to stop Daniel from praying. Daniel knew he might get into trouble, but he continued speaking with God. He was not showing off; prayer was an important part of his day.\n\nThe king cared about Daniel, but he could not change the law he had signed. Daniel was placed in a den with lions. All night the king worried about his friend. God protected Daniel, and in the morning the king happily found him safe. Daniel walked out of the den unharmed. This story does not promise that life will never be difficult. It reminds us that we can trust God, be honest, and keep choosing what is right even when others make a different choice.",
    },
    UK: {
      title: "Даниїл і спокійна сміливість",
      passage: "Даниїла 6",
      text: "Даниїл жив далеко від рідного краю, але не забував про Бога. Він був чесним, мудрим і допомагав цареві, тому деякі урядовці почали йому заздрити. Вони придумали хитрий закон, щоб Даниїл перестав молитися. Він знав, що через це може потрапити в біду, але й далі розмовляв з Богом. Він не вихвалявся: молитва була важливою частиною його дня.\n\nЦар любив Даниїла, але не міг скасувати підписаний закон. Даниїла замкнули в ямі з левами. Цар усю ніч хвилювався за друга. Бог захистив Даниїла, і вранці цар із радістю побачив, що той живий і неушкоджений. Даниїл вийшов із ями. Ця історія не обіцяє, що труднощів ніколи не буде. Вона нагадує: ми можемо довіряти Богові, бути чесними й обирати добро, навіть коли інші чинять інакше.",
    },
    DE: {
      title: "Daniel und der stille Mut",
      passage: "Daniel 6",
      text: "Daniel lebte weit weg von seiner Heimat, aber er vergaß Gott nicht. Er war ehrlich, klug und half dem König. Deshalb wurden einige Beamte neidisch. Sie erfanden ein Gesetz, das Daniel vom Beten abhalten sollte. Daniel wusste, dass er dadurch Schwierigkeiten bekommen könnte. Trotzdem betete er weiter. Er wollte niemandem etwas beweisen; das Gebet gehörte zu seinem Alltag.\n\nDer König mochte Daniel, konnte das unterschriebene Gesetz aber nicht ändern. Daniel wurde in eine Höhle mit Löwen gebracht. Die ganze Nacht sorgte sich der König um seinen Freund. Gott beschützte Daniel, und am Morgen fand der König ihn unverletzt. Daniel kam sicher aus der Höhle. Die Geschichte verspricht nicht, dass es nie Probleme gibt. Sie erinnert uns daran, Gott zu vertrauen, ehrlich zu sein und das Gute zu wählen, auch wenn andere anders handeln.",
    },
    ES: {
      title: "Daniel y el valor sereno",
      passage: "Daniel 6",
      text: "Daniel vivía lejos de su hogar, pero no se olvidaba de Dios. Era honrado, sabio y ayudaba al rey, así que algunos funcionarios empezaron a tenerle envidia. Inventaron una ley para impedir que Daniel orara. Él sabía que podía meterse en problemas, pero siguió hablando con Dios. No quería presumir; la oración era una parte importante de su día.\n\nEl rey apreciaba a Daniel, pero no podía cambiar la ley que había firmado. Daniel fue llevado a una cueva con leones. El rey se preocupó por su amigo durante toda la noche. Dios protegió a Daniel y, por la mañana, el rey lo encontró a salvo. Daniel salió de la cueva sin daño. Esta historia no promete que nunca tendremos dificultades. Nos recuerda que podemos confiar en Dios, ser honrados y elegir lo correcto aunque otros elijan algo distinto.",
    },
    FR: {
      title: "Daniel et le courage tranquille",
      passage: "Daniel 6",
      text: "Daniel vivait loin de son pays, mais il n’oubliait pas Dieu. Il était honnête, sage et aidait le roi. Certains responsables devinrent jaloux et inventèrent une loi pour empêcher Daniel de prier. Daniel savait qu’il risquait d’avoir des ennuis, mais il continua à parler à Dieu. Il ne cherchait pas à se faire remarquer : la prière faisait partie de sa journée.\n\nLe roi aimait Daniel, mais ne pouvait pas changer la loi qu’il avait signée. Daniel fut placé dans une fosse avec des lions. Toute la nuit, le roi s’inquiéta pour son ami. Dieu protégea Daniel et, le matin, le roi le retrouva sain et sauf. Daniel sortit de la fosse. Cette histoire ne promet pas que nous n’aurons jamais de difficultés. Elle nous rappelle que nous pouvons faire confiance à Dieu, rester honnêtes et choisir le bien même quand d’autres font un autre choix.",
    },
    IT: {
      title: "Daniele e il coraggio tranquillo",
      passage: "Daniele 6",
      text: "Daniele viveva lontano dalla sua terra, ma non dimenticava Dio. Era onesto, saggio e aiutava il re; per questo alcuni funzionari diventarono gelosi. Inventarono una legge per impedirgli di pregare. Daniele sapeva che avrebbe potuto avere dei guai, ma continuò a parlare con Dio. Non voleva mettersi in mostra: la preghiera era una parte importante della sua giornata.\n\nIl re voleva bene a Daniele, ma non poteva cambiare la legge firmata. Daniele fu messo in una fossa con i leoni. Per tutta la notte il re si preoccupò per il suo amico. Dio protesse Daniele e al mattino il re lo trovò sano e salvo. Daniele uscì dalla fossa. Questa storia non promette che non avremo mai difficoltà. Ci ricorda che possiamo fidarci di Dio, essere onesti e scegliere il bene anche quando gli altri fanno una scelta diversa.",
    },
    PT: {
      title: "Daniel e a coragem tranquila",
      passage: "Daniel 6",
      text: "Daniel vivia longe da sua terra, mas não se esquecia de Deus. Era honesto, sábio e ajudava o rei, por isso alguns oficiais ficaram com inveja. Inventaram uma lei para impedir Daniel de orar. Ele sabia que podia ter problemas, mas continuou a falar com Deus. Não queria mostrar-se; a oração era uma parte importante do seu dia.\n\nO rei gostava de Daniel, mas não podia mudar a lei que tinha assinado. Daniel foi colocado numa cova com leões. Durante toda a noite, o rei preocupou-se com o amigo. Deus protegeu Daniel e, de manhã, o rei encontrou-o em segurança. Daniel saiu da cova sem ferimentos. Esta história não promete que nunca teremos dificuldades. Lembra-nos que podemos confiar em Deus, ser honestos e escolher o que é certo, mesmo quando os outros escolhem de outra maneira.",
    },
    KO: {
      title: "다니엘과 조용한 용기",
      passage: "다니엘 6장",
      text: "다니엘은 고향에서 멀리 떨어져 살았지만 하나님을 잊지 않았어요. 정직하고 지혜로웠으며 왕을 도와주었기 때문에 몇몇 관리들이 질투했어요. 그들은 다니엘이 기도하지 못하게 하는 법을 만들었어요. 다니엘은 어려움을 겪을 수 있다는 걸 알았지만 계속 하나님께 기도했어요. 누구에게 보이려는 것이 아니었어요. 기도는 다니엘의 하루에서 중요한 일이었어요.\n\n왕은 다니엘을 아꼈지만 이미 서명한 법을 바꿀 수 없었어요. 다니엘은 사자들이 있는 굴에 들어갔어요. 왕은 밤새 친구를 걱정했어요. 하나님께서 다니엘을 지켜 주셨고, 아침에 왕은 다니엘이 안전한 것을 보고 기뻐했어요. 다니엘은 다치지 않고 굴에서 나왔어요. 이 이야기는 어려움이 전혀 없을 거라고 약속하지 않아요. 하나님을 믿고 정직하게 살며, 다른 사람들이 다른 길을 택해도 옳은 일을 선택할 수 있다고 알려줘요.",
    },
    CSB: {
      title: "Daniel ë spokojné òdwôżné serce",
      passage: "Daniel 6",
      text: "Daniel żił dalek òd swòji zemi, ale nie zabôcził ò Bògu. Béł ùczciwi, mądri ë pòmôgôł królowi, dlôte jinszi ùrzãdnicy zaczãlë mù zazdrzec. Wëmëslëlë prawò, chtërno miało zakôzac Danielowi modlitwë. Daniel wiedzôł, że mòże miec kłopòtë, ale dali gôdôł z Bògã. Nie chcoł sã chwôlic; modlitwa bëła wiôłdżi czãscą jegò dnia.\n\nKról lubił Daniela, ale ni mògł zmienic prawò, chtërno pòdpisał. Daniela zamknãlë w jaskini z lwama. Król całi noc sã ò niego martwił. Bóg strzegł Daniela, ë rano król ùzdrzôł, że jegò przëjacél je cały ë zdrów. Daniel wëszedł z jaskinie bezpieczno. Ta historia nie gôdô, że nigle nie mdzemë miec kłopòtów. Przëpòminô nam, bë wierzëc Bògu, bëc ùczciwima ë wëbierac dobré, téż czej jinszi wëbierają jinaczi.",
    },
    RU: {
      title: "Даниил и спокойная смелость",
      passage: "Даниил 6",
      text: "Даниил жил далеко от родины, но не забывал о Боге. Он был честным, мудрым и помогал царю, поэтому некоторые чиновники ему завидовали. Они придумали закон, который должен был помешать Даниилу молиться. Он знал, что из-за этого могут быть неприятности, но продолжал говорить с Богом. Он не хвастался: молитва была важной частью его дня.\n\nЦарь любил Даниила, но не мог изменить подписанный закон. Даниила поместили в яму со львами. Всю ночь царь переживал за друга. Бог защитил Даниила, и утром царь с радостью увидел, что тот цел и невредим. Даниил вышел из ямы. Эта история не обещает, что трудностей не будет. Она напоминает, что можно доверять Богу, быть честным и выбирать добро, даже если другие поступают иначе.",
    },
    JA: {
      title: "ダニエルと静かな勇気",
      passage: "ダニエル書 6章",
      text: "ダニエルは故郷から遠く離れて暮らしていましたが、神を忘れませんでした。誠実で賢く、王を助けていたので、役人たちはねたみました。彼らはダニエルが祈れなくなるような法律を作りました。困ったことになると分かっていても、ダニエルは神に祈り続けました。人に見せるためではなく、祈りは毎日の大切な時間だったのです。\n\n王はダニエルを大切に思っていましたが、署名した法律を変えられませんでした。ダニエルはライオンのいる穴に入れられました。王は一晩中、友だちのことを心配しました。神はダニエルを守り、朝、王は無事な姿を見つけて喜びました。ダニエルは傷つかずに穴から出ました。この物語は困難がなくなると約束するものではありません。神を信頼し、正直に生き、ほかの人が違う道を選んでも正しいことを選ぶよう教えてくれます。",
    },
  },
  "jonah-and-great-fish": {
    PL: {
      title: "Jonasz i druga szansa",
      passage: "Jonasza 1–3",
      text: "Bóg poprosił Jonasza, by poszedł do wielkiego miasta i zachęcił jego mieszkańców do zmiany postępowania. Jonasz nie chciał tam iść. Wsiadł na statek płynący w przeciwną stronę, ale na morzu rozpętała się gwałtowna burza. Żeglarze bardzo się przestraszyli. Jonasz zrozumiał, że ucieka przed zadaniem, które powierzył mu Bóg.\n\nJonasz znalazł się w morzu, a Bóg sprawił, że połknęła go wielka ryba. W jej wnętrzu Jonasz modlił się i prosił o pomoc. Po pewnym czasie ryba wypłynęła na brzeg i Jonasz znów stanął na lądzie. Tym razem poszedł do miasta i przekazał Boże ostrzeżenie. Mieszkańcy posłuchali i zaczęli postępować lepiej. Jonasz nauczył się, że nie warto uciekać od dobra, a Bóg daje ludziom szansę, by mogli zacząć od nowa.",
    },
    EN: {
      title: "Jonah and a second chance",
      passage: "Jonah 1–3",
      text: "God asked Jonah to go to a great city and encourage its people to change their ways. Jonah did not want to go. He boarded a ship sailing in the opposite direction, but a fierce storm rose over the sea. The sailors were frightened. Jonah realized that he was running away from the task God had given him.\n\nJonah ended up in the sea, and God provided a great fish to swallow him. Inside the fish, Jonah prayed and asked for help. After a while, the fish brought him safely to shore. This time Jonah went to the city and shared God's warning. The people listened and began to make better choices. Jonah learned that it is not good to run away from doing what is right, and that God gives people a chance to begin again.",
    },
    UK: {
      title: "Йона і другий шанс",
      passage: "Йони 1–3",
      text: "Бог попросив Йону піти до великого міста й закликати його жителів змінити свою поведінку. Йона не хотів туди йти. Він сів на корабель, що плив у протилежний бік, але на морі здійнялася сильна буря. Моряки злякалися. Йона зрозумів, що тікає від завдання, яке доручив йому Бог.\n\nЙона опинився в морі, а Бог послав велику рибу, яка проковтнула його. Усередині риби Йона молився й просив про допомогу. Через деякий час риба винесла його на берег. Тепер Йона пішов до міста й передав Боже застереження. Люди послухалися й почали чинити краще. Йона зрозумів, що не варто тікати від добрих справ, а Бог дає людям можливість почати спочатку.",
    },
    DE: {
      title: "Jona und eine zweite Chance",
      passage: "Jona 1–3",
      text: "Gott bat Jona, in eine große Stadt zu gehen und die Menschen zu ermutigen, ihr Verhalten zu ändern. Jona wollte nicht gehen. Er stieg auf ein Schiff, das in die entgegengesetzte Richtung fuhr. Doch auf dem Meer zog ein heftiger Sturm auf, und die Seeleute bekamen große Angst. Jona merkte, dass er vor der Aufgabe davonlief, die Gott ihm gegeben hatte.\n\nJona geriet ins Meer, und Gott ließ einen großen Fisch kommen, der ihn verschluckte. Im Bauch des Fisches betete Jona und bat um Hilfe. Nach einiger Zeit brachte der Fisch ihn sicher ans Ufer. Diesmal ging Jona in die Stadt und überbrachte Gottes Warnung. Die Menschen hörten zu und begannen, bessere Entscheidungen zu treffen. Jona lernte, dass es nicht gut ist, vor dem Richtigen davonzulaufen, und dass Gott Menschen eine neue Chance schenkt.",
    },
    ES: {
      title: "Jonás y una segunda oportunidad",
      passage: "Jonás 1–3",
      text: "Dios le pidió a Jonás que fuera a una gran ciudad y animara a sus habitantes a cambiar su manera de vivir. Jonás no quería ir. Subió a un barco que navegaba en dirección contraria, pero estalló una fuerte tormenta. Los marineros tuvieron mucho miedo. Jonás comprendió que estaba huyendo de la tarea que Dios le había confiado.\n\nJonás terminó en el mar, y Dios hizo que un gran pez se lo tragara. Dentro del pez, Jonás oró y pidió ayuda. Después de un tiempo, el pez lo dejó sano y salvo en la orilla. Esta vez Jonás fue a la ciudad y compartió la advertencia de Dios. La gente escuchó y empezó a tomar mejores decisiones. Jonás aprendió que no es bueno huir de lo correcto y que Dios da a las personas la oportunidad de empezar de nuevo.",
    },
    FR: {
      title: "Jonas et une seconde chance",
      passage: "Jonas 1–3",
      text: "Dieu demanda à Jonas d’aller dans une grande ville pour encourager ses habitants à changer de conduite. Jonas ne voulait pas y aller. Il monta sur un bateau qui partait dans l’autre direction, mais une violente tempête éclata. Les marins eurent très peur. Jonas comprit qu’il fuyait la mission que Dieu lui avait confiée.\n\nJonas se retrouva dans la mer, et Dieu fit venir un grand poisson qui l’avala. À l’intérieur, Jonas pria et demanda de l’aide. Après quelque temps, le poisson le déposa sain et sauf sur le rivage. Cette fois, Jonas alla dans la ville et transmit l’avertissement de Dieu. Les habitants l’écoutèrent et commencèrent à faire de meilleurs choix. Jonas apprit qu’il ne faut pas fuir ce qui est juste et que Dieu donne à chacun une chance de recommencer.",
    },
    IT: {
      title: "Giona e una seconda possibilità",
      passage: "Giona 1–3",
      text: "Dio chiese a Giona di andare in una grande città e invitare i suoi abitanti a cambiare comportamento. Giona non voleva andarci. Salì su una nave diretta dalla parte opposta, ma sul mare scoppiò una forte tempesta. I marinai ebbero paura. Giona capì che stava scappando dal compito che Dio gli aveva affidato.\n\nGiona finì in mare e Dio mandò un grande pesce che lo inghiottì. Dentro il pesce, Giona pregò e chiese aiuto. Dopo un po’, il pesce lo riportò sano e salvo sulla riva. Questa volta Giona andò in città e riferì l’avvertimento di Dio. Gli abitanti ascoltarono e cominciarono a fare scelte migliori. Giona imparò che non è bene fuggire da ciò che è giusto e che Dio offre alle persone la possibilità di ricominciare.",
    },
    PT: {
      title: "Jonas e uma segunda oportunidade",
      passage: "Jonas 1–3",
      text: "Deus pediu a Jonas que fosse a uma grande cidade e encorajasse os seus habitantes a mudar de vida. Jonas não queria ir. Entrou num barco que seguia na direção contrária, mas surgiu uma tempestade muito forte. Os marinheiros ficaram assustados. Jonas percebeu que estava a fugir da tarefa que Deus lhe tinha confiado.\n\nJonas acabou no mar, e Deus enviou um grande peixe que o engoliu. Dentro do peixe, Jonas orou e pediu ajuda. Algum tempo depois, o peixe deixou-o em segurança na praia. Desta vez, Jonas foi à cidade e transmitiu o aviso de Deus. As pessoas ouviram e começaram a fazer escolhas melhores. Jonas aprendeu que não devemos fugir do que é certo e que Deus dá às pessoas a oportunidade de começar de novo.",
    },
    KO: {
      title: "요나와 두 번째 기회",
      passage: "요나 1–3장",
      text: "하나님께서는 요나에게 큰 도시로 가서 사람들이 잘못된 행동을 바꾸도록 전하라고 하셨어요. 요나는 가고 싶지 않았어요. 반대 방향으로 가는 배를 탔지만 바다에 큰 폭풍이 일어났어요. 선원들은 무서워했어요. 요나는 하나님께서 맡기신 일을 피해 도망치고 있다는 걸 깨달았어요.\n\n요나는 바다에 빠졌고 하나님께서는 큰 물고기를 보내 요나를 삼키게 하셨어요. 물고기 뱃속에서 요나는 기도하며 도움을 구했어요. 얼마 뒤 물고기는 요나를 안전하게 해변으로 데려다주었어요. 이번에는 요나가 도시로 가서 하나님의 경고를 전했어요. 사람들은 그 말을 듣고 더 나은 행동을 시작했어요. 요나는 옳은 일을 피하지 말아야 하며 하나님께서 다시 시작할 기회를 주신다는 것을 배웠어요.",
    },
    CSB: {
      title: "Jonasz ë drëgô szansa",
      passage: "Jonasz 1–3",
      text: "Bóg pòproszył Jonasza, żebë szedł do wiôldżégò miasta ë pòprosył jegò mieszkôńców ò zmianã pòstãpòwaniô. Jonasz nie chcoł tam jic. Wlôzł na łódz, chtërna płënãła w drëgą stronã, ale na mòrzu pòwstała wiôldżô burza. Żeglôrzë sã bòjelë. Jonasz zrozmiôł, że ùcékô òd zadaniô, chtërno dôł mù Bóg.\n\nJonasz nalôzł sã w mòrzu, a Bóg dôł wiôldżą ribã, chtërna gò pòłknãła. W jich wnãtrzu Jonasz sã modlił ë prosził ò pòmòc. Pò czile czasu ribô wëniosła gò bezpieczno na brzeg. Terô Jonasz szedł do miasta ë pòwiedzôł lëdzóm Bòżi ostrzeg. Mieszkôńcë pòsłëchelë ë zaczãlë robic lepi. Jonasz ùczëł sã, że nie je dobré ùcékac òd dobregò ë że Bóg dôwô lëdzóm szansã zaczënac òd nowa.",
    },
    RU: {
      title: "Иона и второй шанс",
      passage: "Иона 1–3",
      text: "Бог попросил Иону отправиться в большой город и призвать его жителей изменить своё поведение. Иона не хотел идти. Он сел на корабль, плывший в другую сторону, но на море начался сильный шторм. Моряки испугались. Иона понял, что убегает от поручения, которое дал ему Бог.\n\nИона оказался в море, и Бог послал большую рыбу, которая проглотила его. Внутри рыбы Иона молился и просил о помощи. Через некоторое время рыба вынесла его на берег. На этот раз Иона пошёл в город и передал предупреждение Бога. Люди послушали и начали поступать лучше. Иона понял, что не стоит убегать от добрых дел, а Бог даёт людям возможность начать всё сначала.",
    },
    JA: {
      title: "ヨナともう一度のチャンス",
      passage: "ヨナ書 1–3章",
      text: "神はヨナに、大きな町へ行き、人々に生き方を改めるよう伝えてほしいと頼みました。ヨナは行きたくありませんでした。反対の方向へ向かう船に乗りましたが、海に激しい嵐が起こりました。船乗りたちはとても怖がりました。ヨナは、神から任された仕事から逃げていたことに気づきました。\n\nヨナは海に落ち、神が送った大きな魚にのみ込まれました。魚のおなかの中で、ヨナは祈り、助けを願いました。しばらくして魚はヨナを岸へ戻しました。今度はヨナは町へ行き、神の警告を伝えました。人々は話を聞き、よりよい行いを始めました。ヨナは、正しいことから逃げてはいけないこと、そして神がもう一度やり直す機会をくださることを学びました。",
    },
  },
};

const storyEndings: Record<KidsStoryKey, Record<LanguageCode, string>> = {
  "david-and-lion": {
    PL: "Dawid wiedział, że opieka nad owcami nie zawsze jest łatwa. Trzeba było szukać dla nich wody, prowadzić je bezpieczną drogą i cierpliwie czekać, gdy któraś zostawała w tyle. Każdego dnia uczył się uważności i odpowiedzialności. Kiedy później stanął przed wielkim wyzwaniem, pamiętał już, że nie musi być sam. Możemy pomyśleć o kimś, komu dziś przyda się nasza pomoc: młodszym dziecku, koledze albo komuś, kto czuje się samotny. Odwaga często zaczyna się od małego dobrego uczynku.",
    EN: "David knew that caring for sheep was not always easy. He had to find water, guide them along safe paths, and wait patiently when one fell behind. Each day taught him to pay attention and take responsibility. Later, when he faced a great challenge, he remembered that he was not alone. We can think of someone who might need our help today: a younger child, a classmate, or someone who feels lonely. Courage often begins with one small, kind action.",
    UK: "Давид знав, що доглядати за вівцями нелегко. Треба було шукати для них воду, вести безпечними стежками й терпляче чекати, якщо якась відставала. Щодня він учився бути уважним і відповідальним. Коли згодом перед ним постало велике випробування, він пам’ятав, що не сам. Подумаймо, кому сьогодні може знадобитися наша допомога: молодшій дитині, однокласнику чи тому, кому самотньо. Сміливість часто починається з маленького доброго вчинку.",
    DE: "David wusste, dass es nicht immer leicht war, Schafe zu hüten. Er musste Wasser finden, sie auf sicheren Wegen führen und geduldig warten, wenn eines zurückblieb. Jeden Tag lernte er, aufmerksam und verantwortungsbewusst zu sein. Als er später vor einer großen Herausforderung stand, erinnerte er sich daran, dass er nicht allein war. Überlegen wir, wer heute unsere Hilfe brauchen könnte: ein jüngeres Kind, ein Mitschüler oder jemand, der sich einsam fühlt. Mut beginnt oft mit einer kleinen guten Tat.",
    ES: "David sabía que cuidar ovejas no siempre era fácil. Tenía que encontrar agua, guiarlas por caminos seguros y esperar con paciencia cuando alguna se quedaba atrás. Cada día aprendía a estar atento y a ser responsable. Más tarde, ante un gran desafío, recordó que no estaba solo. Pensemos en quién podría necesitar nuestra ayuda hoy: un niño más pequeño, un compañero o alguien que se siente solo. El valor muchas veces comienza con un pequeño gesto de bondad.",
    FR: "David savait que garder les moutons n’était pas toujours facile. Il devait trouver de l’eau, les guider sur des chemins sûrs et attendre patiemment quand l’un d’eux prenait du retard. Chaque jour lui apprenait l’attention et la responsabilité. Plus tard, devant un grand défi, il se souvint qu’il n’était pas seul. Pensons à quelqu’un qui pourrait avoir besoin de notre aide aujourd’hui : un enfant plus jeune, un camarade ou une personne qui se sent seule. Le courage commence souvent par un petit geste de bonté.",
    IT: "Davide sapeva che prendersi cura delle pecore non era sempre facile. Doveva trovare l’acqua, guidarle lungo sentieri sicuri e aspettare con pazienza quando una restava indietro. Ogni giorno imparava a essere attento e responsabile. Più tardi, davanti a una grande sfida, ricordò di non essere solo. Pensiamo a chi potrebbe aver bisogno del nostro aiuto oggi: un bambino più piccolo, un compagno o qualcuno che si sente solo. Il coraggio spesso comincia con un piccolo gesto gentile.",
    PT: "David sabia que cuidar das ovelhas nem sempre era fácil. Tinha de encontrar água, guiá-las por caminhos seguros e esperar com paciência quando alguma ficava para trás. Todos os dias aprendia a estar atento e a ser responsável. Mais tarde, diante de um grande desafio, lembrou-se de que não estava sozinho. Pensemos em quem pode precisar da nossa ajuda hoje: uma criança mais nova, um colega ou alguém que se sente só. A coragem começa muitas vezes com um pequeno gesto bondoso.",
    KO: "다윗은 양들을 돌보는 일이 언제나 쉽지는 않다는 걸 알았어요. 물을 찾아주고 안전한 길로 이끌며 뒤처진 양을 참을성 있게 기다려야 했어요. 다윗은 매일 주의 깊음과 책임감을 배웠어요. 나중에 큰 어려움을 만났을 때, 그는 혼자가 아니라는 걸 기억했어요. 오늘 우리의 도움이 필요한 사람이 누구인지 생각해 봐요. 어린 동생이나 친구, 외로움을 느끼는 사람일 수도 있어요. 용기는 작은 친절을 베푸는 일에서 시작되곤 해요.",
    CSB: "Dawid wiedzôł, że òpiekòwanié sã òwcama nie je wiedno łătczé. Mùszôł nalezc wòdã, prowadzëc je bezpieczną stegną ë czëkac cierpliwie, czej chtos òstôwôł zôs. Kòżdi dzeń ùczëł sã ùwôżnotë ë òdpòwiedzalnotë. Czej pòzdni stół przed wiôldżim wëzwaniem, pamiãtôł, że nie je sóm. Mòżemë pòmyslec, kòmu dzysô mòżemë pòmóc: młodszemu dzecã, drëchòwi abò kòmùs, co czëje sã sam. Òdwôga czãsto zaczënô sã òd małégò dobregò ùczinkù.",
    RU: "Давид знал, что заботиться об овцах не всегда легко. Нужно было находить для них воду, вести безопасными тропами и терпеливо ждать, если кто-то отставал. Каждый день он учился внимательности и ответственности. Позже, когда перед ним возникло большое испытание, он помнил, что не один. Подумаем, кому сегодня может понадобиться наша помощь: младшему ребёнку, однокласснику или тому, кто чувствует себя одиноко. Смелость часто начинается с небольшого доброго поступка.",
    JA: "羊の世話はいつも簡単ではないと、ダビデは知っていました。水を探し、安全な道へ導き、遅れている羊がいれば辛抱強く待たなければなりません。毎日、注意深さと責任感を学びました。後に大きな困難に向き合った時、ひとりではないことを思い出しました。今日、助けを必要としている人は誰でしょう。年下の子や友だち、寂しい思いをしている人かもしれません。勇気は、小さな親切から始まることがあります。",
  },
  "noah-and-ark": {
    PL: "Budowa arki wymagała od Noego i jego rodziny cierpliwości oraz współpracy. Każdy miał coś do zrobienia, a zwierzętom trzeba było przygotować miejsce i jedzenie. Gdy padał deszcz, nie mogli od razu wiedzieć, kiedy znów zobaczą suchą ziemię. Mimo to troszczyli się o siebie nawzajem i czekali dzień po dniu. Po wyjściu z arki mogli rozpocząć nowe życie. Tęcza przypominała im o obietnicy Boga. My także możemy być dobrymi opiekunami: pomagać rodzinie, szanować zwierzęta i dbać o świat, który nas otacza.",
    EN: "Building the ark asked Noah and his family to be patient and work together. Everyone had something to do, and the animals needed space and food. While the rain fell, they could not know exactly when they would see dry land again. Still, they cared for one another and waited one day at a time. When they left the ark, they could begin a new life. The rainbow reminded them of God's promise. We can also be caring helpers: supporting our family, treating animals kindly, and looking after the world around us.",
    UK: "Будівництво ковчега вимагало від Ноя та його родини терпіння й спільної праці. Кожен мав своє завдання, а тваринам потрібно було підготувати місце та їжу. Поки йшов дощ, вони не знали, коли знову побачать суху землю. Та вони дбали одне про одного й чекали день за днем. Вийшовши з ковчега, вони змогли почати нове життя. Веселка нагадала їм про Божу обіцянку. І ми можемо бути турботливими: допомагати родині, лагідно ставитися до тварин і берегти світ навколо нас.",
    DE: "Der Bau der Arche verlangte Noah und seiner Familie Geduld und Zusammenarbeit ab. Jeder hatte eine Aufgabe, und für die Tiere mussten Platz und Futter vorbereitet werden. Während es regnete, wussten sie nicht, wann sie wieder trockenes Land sehen würden. Trotzdem kümmerten sie sich umeinander und warteten Tag für Tag. Als sie die Arche verließen, konnten sie ein neues Leben beginnen. Der Regenbogen erinnerte sie an Gottes Versprechen. Auch wir können fürsorglich sein: unserer Familie helfen, Tiere freundlich behandeln und die Welt um uns herum schützen.",
    ES: "Construir el arca exigió paciencia y trabajo en equipo a Noé y a su familia. Cada uno tenía algo que hacer, y había que preparar espacio y comida para los animales. Mientras llovía, no sabían cuándo volverían a ver tierra seca. Aun así, se cuidaron unos a otros y esperaron día tras día. Al salir del arca pudieron empezar una nueva vida. El arcoíris les recordó la promesa de Dios. Nosotros también podemos cuidar: ayudar a nuestra familia, tratar bien a los animales y proteger el mundo que nos rodea.",
    FR: "La construction de l’arche demanda à Noé et à sa famille de la patience et de la coopération. Chacun avait quelque chose à faire, et il fallait préparer de la place et de la nourriture pour les animaux. Pendant la pluie, ils ne savaient pas quand ils reverraient la terre sèche. Pourtant, ils prenaient soin les uns des autres et attendaient jour après jour. En sortant de l’arche, ils purent commencer une nouvelle vie. L’arc-en-ciel leur rappela la promesse de Dieu. Nous aussi, nous pouvons aider, respecter les animaux et protéger le monde qui nous entoure.",
    IT: "Costruire l’arca richiese pazienza e collaborazione a Noè e alla sua famiglia. Ognuno aveva un compito e bisognava preparare spazio e cibo per gli animali. Mentre pioveva, non sapevano quando avrebbero rivisto la terra asciutta. Eppure si prendevano cura gli uni degli altri e aspettavano giorno dopo giorno. Quando uscirono dall’arca, poterono iniziare una nuova vita. L’arcobaleno ricordò loro la promessa di Dio. Anche noi possiamo prenderci cura degli altri, aiutare la famiglia, trattare bene gli animali e proteggere il mondo intorno a noi.",
    PT: "Construir a arca exigiu paciência e cooperação de Noé e da sua família. Cada pessoa tinha uma tarefa, e era preciso preparar espaço e alimento para os animais. Enquanto chovia, não sabiam quando voltariam a ver terra seca. Mesmo assim, cuidaram uns dos outros e esperaram dia após dia. Quando saíram da arca, puderam começar uma vida nova. O arco-íris recordou-lhes a promessa de Deus. Também podemos cuidar dos outros: ajudar a família, tratar bem os animais e proteger o mundo à nossa volta.",
    KO: "방주를 만드는 동안 노아와 가족에게는 인내와 협력이 필요했어요. 모두가 맡은 일이 있었고 동물들을 위한 자리와 먹이도 준비해야 했어요. 비가 내리는 동안 언제 다시 마른 땅을 볼 수 있을지 알 수 없었어요. 그래도 서로를 돌보며 하루하루 기다렸어요. 방주에서 나온 뒤에는 새로운 삶을 시작할 수 있었어요. 무지개는 하나님의 약속을 기억하게 해 주었어요. 우리도 가족을 돕고 동물을 친절하게 대하며 주변 세상을 아끼는 사람으로 살아갈 수 있어요.",
    CSB: "Ùdbùdowanié arce żądało òd Noego ë jegò rodzëznë cierpliwòtë ë spółrobòtë. Kòżdi miôł cos do zrobieniô, a zwierzãtóm mùszelë przëgotowac môl ë jedzenié. Czej padôł dżdż, nie wiedzëlë, czej znowa ùzdrzą suchą zemiã. Jednako òpiekòwelë sã jeden drëdżim ë czëkelë dzéń pò dniu. Jak wëszlë z arce, mòglë zaczënac nowé żëcé. Tãcza przëpòminała ò Bòżi obietnice. Mòżemë téż pòmôgac familiji, dobrze traktowac zwierzãta ë dbac ò swiat kòle nas.",
    RU: "Строительство ковчега требовало от Ноя и его семьи терпения и совместной работы. У каждого было своё дело, а животным нужно было приготовить место и пищу. Пока шёл дождь, они не знали, когда снова увидят сухую землю. Но они заботились друг о друге и ждали день за днём. Выйдя из ковчега, они смогли начать новую жизнь. Радуга напомнила им об обещании Бога. Мы тоже можем заботиться о близких, помогать семье, быть добрыми к животным и беречь мир вокруг нас.",
    JA: "箱舟を造るには、ノアと家族の辛抱と協力が必要でした。一人ひとりにすることがあり、動物たちの場所や食べ物も用意しました。雨が降っている間、いつ乾いた地面が見えるのか分かりませんでした。それでも互いを大切にし、一日ずつ待ちました。箱舟を出た後、新しい生活が始まりました。虹は神の約束を思い出させました。私たちも家族を助け、動物に優しくし、周りの世界を大切にできます。",
  },
  "daniel-and-lions": {
    PL: "Daniel nie wiedział, co wydarzy się następnego dnia, ale każdego dnia starał się żyć uczciwie i pomagać innym. Nawet kiedy nowe prawo utrudniło mu modlitwę, nie przestał rozmawiać z Bogiem. Król zrozumiał, że jego przyjaciel nie zrobił nic złego, i czekał na poranek z wielką nadzieją. Gdy zobaczył Daniela całego i zdrowego, ucieszył się, że Bóg go ochronił. Odwaga Daniela była spokojna: nie krzywdził innych i nie odpowiadał złością na zazdrość. Czasem odważnie jest powiedzieć prawdę, dotrzymać obietnicy albo stanąć po stronie kogoś, kogo inni niesprawiedliwie traktują.",
    EN: "Daniel did not know what the next day would bring, but each day he tried to live honestly and help others. Even when a new law made it difficult to pray, he kept speaking with God. The king understood that his friend had done nothing wrong and waited for morning with hope. When he found Daniel safe, he was glad that God had protected him. Daniel's courage was calm: he did not hurt anyone or answer jealousy with anger. Sometimes courage means telling the truth, keeping a promise, or standing beside someone who is being treated unfairly.",
    UK: "Даниїл не знав, що принесе наступний день, але щодня намагався жити чесно й допомагати іншим. Навіть коли новий закон ускладнив молитву, він продовжував говорити з Богом. Цар розумів, що його друг не зробив нічого поганого, і з надією чекав ранку. Побачивши Даниїла живим і здоровим, він зрадів, що Бог його захистив. Сміливість Даниїла була спокійною: він не кривдив інших і не відповідав злістю на заздрість. Іноді сміливість — це сказати правду, дотримати обіцянку або підтримати того, з ким чинять несправедливо.",
    DE: "Daniel wusste nicht, was der nächste Tag bringen würde, aber jeden Tag bemühte er sich, ehrlich zu leben und anderen zu helfen. Auch als ein neues Gesetz das Beten schwierig machte, sprach er weiter mit Gott. Der König wusste, dass sein Freund nichts Falsches getan hatte, und wartete voller Hoffnung auf den Morgen. Als er Daniel unversehrt fand, freute er sich über Gottes Schutz. Daniels Mut war ruhig: Er verletzte niemanden und begegnete dem Neid nicht mit Zorn. Mut kann bedeuten, die Wahrheit zu sagen, ein Versprechen zu halten oder jemandem beizustehen, der ungerecht behandelt wird.",
    ES: "Daniel no sabía qué traería el día siguiente, pero cada día intentaba vivir con honradez y ayudar a los demás. Aunque una nueva ley dificultaba la oración, siguió hablando con Dios. El rey comprendió que su amigo no había hecho nada malo y esperó la mañana con esperanza. Al encontrar a Daniel sano y salvo, se alegró de que Dios lo hubiera protegido. El valor de Daniel era sereno: no hacía daño a nadie ni respondía con ira a la envidia. A veces, ser valiente significa decir la verdad, cumplir una promesa o apoyar a alguien que recibe un trato injusto.",
    FR: "Daniel ne savait pas ce que le lendemain lui réservait, mais chaque jour il essayait de vivre honnêtement et d’aider les autres. Même quand une nouvelle loi rendit la prière difficile, il continua à parler à Dieu. Le roi comprit que son ami n’avait rien fait de mal et attendit le matin avec espoir. En retrouvant Daniel sain et sauf, il se réjouit que Dieu l’ait protégé. Le courage de Daniel était paisible : il ne faisait de mal à personne et ne répondait pas à la jalousie par la colère. Être courageux, c’est parfois dire la vérité, tenir une promesse ou soutenir une personne traitée injustement.",
    IT: "Daniele non sapeva cosa avrebbe portato il giorno dopo, ma ogni giorno cercava di vivere con onestà e aiutare gli altri. Anche quando una nuova legge rese difficile pregare, continuò a parlare con Dio. Il re capì che il suo amico non aveva fatto nulla di male e aspettò il mattino pieno di speranza. Quando trovò Daniele sano e salvo, fu felice che Dio lo avesse protetto. Il coraggio di Daniele era tranquillo: non faceva del male a nessuno e non rispondeva all’invidia con rabbia. A volte essere coraggiosi significa dire la verità, mantenere una promessa o stare vicino a chi è trattato ingiustamente.",
    PT: "Daniel não sabia o que o dia seguinte traria, mas todos os dias procurava viver com honestidade e ajudar os outros. Mesmo quando uma nova lei tornou difícil orar, continuou a falar com Deus. O rei percebeu que o amigo não tinha feito nada de errado e esperou pela manhã com esperança. Ao encontrar Daniel são e salvo, ficou contente por Deus o ter protegido. A coragem de Daniel era tranquila: não magoava ninguém nem respondia à inveja com raiva. Às vezes, ser corajoso significa dizer a verdade, cumprir uma promessa ou apoiar alguém que está a ser tratado injustamente.",
    KO: "다니엘은 다음 날 무슨 일이 일어날지 몰랐지만 매일 정직하게 살고 다른 사람을 도우려고 했어요. 새로운 법 때문에 기도가 어려워졌을 때도 하나님께 기도했어요. 왕은 친구가 잘못한 일이 없다는 걸 알고 희망을 품고 아침을 기다렸어요. 다니엘이 무사한 것을 보고 하나님께서 지켜 주셨다며 기뻐했어요. 다니엘의 용기는 조용하고 따뜻했어요. 다른 사람을 해치지 않았고 질투에 화로 대답하지 않았어요. 때로는 진실을 말하고 약속을 지키며 부당한 대우를 받는 사람 곁에 서는 것이 용기예요.",
    CSB: "Daniel nie wiedzôł, co mdze jutro, ale kòżdi dzeń starał sã żëc ùczciwie ë pòmôgac jinszim. Nawet czej nowé prawò utrudniło mù modlitwã, nie przestôł gôdôc z Bògã. Król wiedzôł, że jegò drëch nie zrobił nic złégò, ë z nadzeją czëkôł na rano. Czej ùzdrzôł Daniela całégò ë zdrowégò, ùciesził sã, że Bóg gò strzegł. Òdwôga Daniela bëła spokojno: nie krziwdzył jinszich ë nie òdpòwiôdôł złoscią na zazdrosc. Òdwôżnym mòże bëc prôwdã rzec, dotrzymac słowa abò stanąc za kòmùs, kògò niesprawiedlëwie traktëją.",
    RU: "Даниил не знал, что принесёт следующий день, но каждый день старался жить честно и помогать другим. Даже когда новый закон затруднил молитву, он продолжал говорить с Богом. Царь понимал, что его друг не сделал ничего плохого, и с надеждой ждал утра. Увидев Даниила целым и невредимым, он обрадовался, что Бог защитил его. Смелость Даниила была спокойной: он никому не вредил и не отвечал гневом на зависть. Иногда смелость — это сказать правду, сдержать обещание или поддержать того, с кем поступают несправедливо.",
    JA: "次の日に何が起こるか分からなくても、ダニエルは毎日正直に暮らし、人を助けようとしました。新しい法律で祈ることが難しくなっても、神に祈り続けました。王は友だちが悪いことをしていないと分かり、希望を持って朝を待ちました。ダニエルが無事だと知ると、神が守ってくださったことを喜びました。ダニエルの勇気は穏やかでした。人を傷つけず、ねたみに怒りで答えませんでした。真実を話すこと、約束を守ること、不公平に扱われている人の味方になることも勇気です。",
  },
  "jonah-and-great-fish": {
    PL: "Wielka ryba nie była dla Jonasza wygodnym domem, ale stała się miejscem, w którym mógł się zatrzymać i przemyśleć swoje decyzje. Jonasz modlił się i zrozumiał, że może poprosić Boga o pomoc, nawet gdy popełnił błąd. Kiedy znów stanął na brzegu, otrzymał kolejną szansę. W mieście ludzie nie zignorowali jego słów. Postanowili zmienić swoje zachowanie, a Jonasz zobaczył, że ostrzeżenie może pomóc komuś wybrać lepszą drogę. Każdy z nas czasem się myli. Ważne, by umieć to zauważyć, przeprosić i spróbować naprawić sytuację.",
    EN: "The great fish was not a comfortable home for Jonah, but it gave him a place to stop and think about his choices. Jonah prayed and understood that he could ask God for help, even after making a mistake. When he reached the shore again, he was given another chance. The people in the city did not ignore his words. They decided to change their behavior, and Jonah saw that a warning can help someone choose a better path. Everyone makes mistakes sometimes. What matters is noticing them, saying sorry, and trying to make things right.",
    UK: "Велика риба не була зручним домом для Йони, але там він зміг зупинитися й обдумати свої рішення. Йона молився й зрозумів, що може просити Бога про допомогу, навіть коли помилився. Коли він знову опинився на березі, то отримав ще один шанс. Жителі міста не проігнорували його слова. Вони вирішили змінити свою поведінку, і Йона побачив, що застереження може допомогти обрати кращий шлях. Кожен іноді помиляється. Важливо помітити це, перепросити й спробувати все виправити.",
    DE: "Der große Fisch war kein gemütliches Zuhause für Jona, aber dort konnte er innehalten und über seine Entscheidungen nachdenken. Jona betete und verstand, dass er Gott um Hilfe bitten durfte, auch wenn er einen Fehler gemacht hatte. Als er wieder am Ufer war, bekam er eine zweite Chance. Die Menschen in der Stadt hörten ihm zu und wollten ihr Verhalten ändern. Jona erkannte, dass eine Warnung jemandem helfen kann, einen besseren Weg zu wählen. Jeder macht manchmal Fehler. Wichtig ist, sie zu bemerken, sich zu entschuldigen und zu versuchen, etwas wiedergutzumachen.",
    ES: "El gran pez no era un hogar cómodo para Jonás, pero allí pudo detenerse y pensar en sus decisiones. Jonás oró y comprendió que podía pedir ayuda a Dios, incluso después de equivocarse. Cuando volvió a la orilla, recibió otra oportunidad. Los habitantes de la ciudad no ignoraron sus palabras. Decidieron cambiar su conducta, y Jonás vio que una advertencia puede ayudar a alguien a escoger un camino mejor. Todos nos equivocamos alguna vez. Lo importante es reconocerlo, pedir perdón e intentar arreglar las cosas.",
    FR: "Le grand poisson n’était pas une maison confortable pour Jonas, mais il lui permit de s’arrêter et de réfléchir à ses choix. Jonas pria et comprit qu’il pouvait demander l’aide de Dieu, même après une erreur. Lorsqu’il retrouva le rivage, il reçut une nouvelle chance. Les habitants de la ville ne firent pas semblant de ne pas entendre. Ils décidèrent de changer de conduite, et Jonas vit qu’un avertissement peut aider quelqu’un à choisir un meilleur chemin. Tout le monde se trompe parfois. L’important est de le reconnaître, de demander pardon et d’essayer de réparer.",
    IT: "Il grande pesce non era una casa comoda per Giona, ma gli diede il tempo di fermarsi e pensare alle sue scelte. Giona pregò e capì che poteva chiedere aiuto a Dio, anche dopo aver sbagliato. Quando tornò sulla riva, ricevette un’altra possibilità. Gli abitanti della città non ignorarono le sue parole. Decisero di cambiare comportamento, e Giona vide che un avvertimento può aiutare qualcuno a scegliere una strada migliore. Tutti sbagliamo qualche volta. L’importante è accorgersene, chiedere scusa e provare a rimediare.",
    PT: "O grande peixe não era uma casa confortável para Jonas, mas deu-lhe tempo para parar e pensar nas suas escolhas. Jonas orou e percebeu que podia pedir ajuda a Deus, mesmo depois de cometer um erro. Quando voltou à praia, recebeu uma nova oportunidade. Os habitantes da cidade não ignoraram as suas palavras. Decidiram mudar de comportamento, e Jonas viu que um aviso pode ajudar alguém a escolher um caminho melhor. Todos nos enganamos às vezes. O importante é reconhecer o erro, pedir desculpa e tentar corrigir o que aconteceu.",
    KO: "큰 물고기 뱃속은 요나에게 편한 집이 아니었지만, 잠시 멈추어 자신의 선택을 생각할 수 있는 곳이었어요. 요나는 기도하며 실수한 뒤에도 하나님께 도움을 구할 수 있다는 걸 깨달았어요. 다시 해변에 도착했을 때 요나는 또 한 번의 기회를 받았어요. 도시 사람들은 요나의 말을 무시하지 않았어요. 행동을 바꾸기로 했고, 요나는 경고가 더 나은 길을 선택하도록 도울 수 있다는 걸 알았어요. 누구나 실수할 수 있어요. 잘못을 알아차리고 사과하며 바로잡으려는 마음이 중요해요.",
    CSB: "Wiôlgô ribô nie bëła dlô Jonasza wëgòdnyma chëczã, ale dôła mù czas zatrzëmôc sã ë pòmyslec ò swòjich decyzjach. Jonasz sã modlił ë zrozmiôł, że mòże prosëc Boga ò pòmòc, nawet czej zrobił felã. Czej znowa stanął na brzegu, dostôł drëgą szansã. Lëdze w miesce nie zabôczëlë jegò słów. Rozmëslelë sã żëc lepi, a Jonasz ùzdrzôł, że òstrzeg mòże pòmóc wëbrac lepszą drogã. Kòżdi czasã robi felë. Wôżné je je ùzdrzec, przeprosëc ë spróbòwac naprawic to, co sã stało.",
    RU: "Большая рыба не была для Ионы уютным домом, но там он смог остановиться и подумать о своих решениях. Иона молился и понял, что может попросить Бога о помощи, даже после ошибки. Вернувшись на берег, он получил ещё один шанс. Жители города не проигнорировали его слова. Они решили изменить своё поведение, и Иона увидел, что предупреждение может помочь выбрать лучший путь. Каждый иногда ошибается. Важно заметить ошибку, извиниться и постараться всё исправить.",
    JA: "大きな魚のおなかは快適な家ではありませんでしたが、ヨナはそこで立ち止まり、自分の選択を考えることができました。ヨナは祈り、間違いをした後でも神に助けを願えると気づきました。岸に戻ったヨナには、もう一度チャンスが与えられました。町の人々は話を無視せず、自分たちの行いを変えることにしました。ヨナは、警告がよりよい道を選ぶ助けになると知りました。誰でも間違えることがあります。気づいて謝り、できることを直すことが大切です。",
  },
};

function isKidsStoryKey(key: string): key is KidsStoryKey {
  return (
    key === "david-and-lion" ||
    key === "noah-and-ark" ||
    key === "daniel-and-lions" ||
    key === "jonah-and-great-fish"
  );
}

export function getKidsStory(
  key: string,
  language: LanguageCode,
): KidsStory | null {
  if (!isKidsStoryKey(key)) {
    return null;
  }

  const story = stories[key][language];
  return { ...story, text: `${story.text}\n\n${storyEndings[key][language]}` };
}
